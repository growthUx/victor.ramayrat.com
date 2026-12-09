import { SYSTEM_PROMPT, buildContext } from "./prompt.ts";
import { DEFAULT_SOURCES, isOverviewQuestion } from "./sources.ts";
import { bookingStep, buildBookingEmail, REPLIES, type BookingData } from "./booking.ts";
import { generate, retrieve, sourceLinks } from "./rag.ts";
import { handleAsk, handleMcp } from "./agent.ts";
import type { Env } from "./env.ts";

export type { Env } from "./env.ts";
export { textDeltas } from "./rag.ts";


/** Send the booking request with the Resend API. */
async function sendBooking(env: Env, data: BookingData): Promise<boolean> {
  const from = env.BOOKING_FROM, to = env.BOOKING_TO, key = env.RESEND_API_KEY;
  if (!from || !to || !key) return false;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
      body: JSON.stringify(buildBookingEmail({ from, to, data })),
    });
    if (!res.ok) console.error("resend failed", res.status, (await res.text()).slice(0, 300));
    return res.ok;
  } catch (e) {
    console.error("booking email failed", e);
    return false;
  }
}

const MAX_MESSAGES = 12;
const MAX_USER_CHARS = 500;
const MAX_HISTORY_CHARS = 6000;
const enc = new TextEncoder();

function originAllowed(origin: string | null, list: string): boolean {
  if (!origin) return false;
  return list.split(",").map((s) => s.trim()).filter(Boolean).some((entry) => {
    const re = new RegExp("^" + entry.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, "[^/]*") + "$");
    return re.test(origin);
  });
}

function cors(origin: string | null): Record<string, string> {
  return {
    "access-control-allow-origin": origin ?? "",
    "access-control-allow-methods": "POST, GET, OPTIONS",
    "access-control-allow-headers": "content-type, accept",
    "access-control-max-age": "86400",
    vary: "origin",
  };
}

function json(body: unknown, status: number, origin: string | null): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store", ...cors(origin) },
  });
}

type Msg = { role: "user" | "assistant"; content: string };

/** Keep plain user and assistant text only. Drop tool, system, and developer messages. */
export function cleanMessages(input: any): Msg[] | null {
  if (!Array.isArray(input)) return null;
  const out: Msg[] = [];
  for (const m of input) {
    if ((m?.role !== "user" && m?.role !== "assistant") || typeof m.content !== "string") continue;
    const content = m.content.trim();
    if (content) out.push({ role: m.role, content });
  }
  const trimmed = out.slice(-MAX_MESSAGES);
  while (trimmed.length && trimmed[0].role !== "user") trimmed.shift();
  if (!trimmed.length || trimmed[trimmed.length - 1].role !== "user") return null;
  if (trimmed[trimmed.length - 1].content.length > MAX_USER_CHARS) return null;
  let total = 0;
  const kept: Msg[] = [];
  for (let i = trimmed.length - 1; i >= 0; i--) {
    total += trimmed[i].content.length;
    if (total > MAX_HISTORY_CHARS && kept.length) break;
    kept.unshift({ ...trimmed[i], content: trimmed[i].content.slice(0, 2000) });
  }
  while (kept.length && kept[0].role !== "user") kept.shift();
  return kept;
}

/** Read Workers AI streaming output (server-sent events) and yield text deltas. */


export async function handleChat(request: Request, env: Env): Promise<Response> {
  const origin = request.headers.get("origin");
  const url = new URL(request.url);

  if (request.method === "OPTIONS") {
    return originAllowed(origin, env.ALLOWED_ORIGINS)
      ? new Response(null, { status: 204, headers: cors(origin) })
      : new Response(null, { status: 403 });
  }
  if (url.pathname === "/api/chat/health" && request.method === "GET") {
    return json({ ok: true, enabled: env.CHAT_ENABLED !== "false" }, 200, originAllowed(origin, env.ALLOWED_ORIGINS) ? origin : null);
  }
  if (url.pathname !== "/api/chat" || request.method !== "POST") return json({ error: "not_found" }, 404, null);
  if (!originAllowed(origin, env.ALLOWED_ORIGINS)) return json({ error: "origin_not_allowed" }, 403, null);
  if (env.CHAT_ENABLED === "false") return json({ error: "chat_disabled" }, 503, origin);

  if (env.RATE_LIMITER) {
    const ip = request.headers.get("cf-connecting-ip") ?? "unknown";
    const { success } = await env.RATE_LIMITER.limit({ key: ip });
    if (!success) return json({ error: "rate_limited" }, 429, origin);
  }

  let body: any;
  try { body = await request.json(); } catch { return json({ error: "bad_json" }, 400, origin); }
  const messages = cleanMessages(body?.messages);
  if (!messages) return json({ error: "bad_messages" }, 400, origin);

  const threadId = typeof body.threadId === "string" ? body.threadId.slice(0, 80) : crypto.randomUUID();
  const runId = typeof body.runId === "string" ? body.runId.slice(0, 80) : crypto.randomUUID();
  const messageId = crypto.randomUUID();

  const { readable, writable } = new TransformStream<Uint8Array>();
  const writer = writable.getWriter();
  const send = (event: Record<string, unknown>) =>
    writer.write(enc.encode(`data: ${JSON.stringify({ ...event, timestamp: Date.now() })}\n\n`));

  const run = async () => {
    try {
      await send({ type: "RUN_STARTED", threadId, runId });

      // Booking flow: the Worker asks for name, email, and purpose, then emails Victor.
      const booking = bookingStep(messages);
      if (booking.action !== "none") {
        let text: string;
        if (booking.action === "reply") text = booking.text;
        else {
          const ok = await sendBooking(env, booking.data);
          text = ok ? REPLIES.done(booking.data.name.split(/\s+/)[0], booking.data.email) : REPLIES.failed;
        }
        await send({ type: "TEXT_MESSAGE_START", messageId, role: "assistant" });
        await send({ type: "TEXT_MESSAGE_CONTENT", messageId, delta: text });
        await send({ type: "TEXT_MESSAGE_END", messageId });
        await send({ type: "RUN_FINISHED", threadId, runId });
        return;
      }

      await send({ type: "STEP_STARTED", stepName: "Searching sources" });

      // Retrieval: use the last few turns so follow-up questions keep their topic.
      const recent = messages.slice(-3).map((m) => ({ role: m.role, content: m.content }));
      const chunks = await retrieve(env, recent);
      const used = sourceLinks(chunks);
      await send({ type: "STEP_FINISHED", stepName: "Searching sources" });
      // General questions get a fixed set of links. Other questions get the sources that were used.
      const lastUser = messages[messages.length - 1].content;
      await send({ type: "CUSTOM", name: "sources", value: isOverviewQuestion(lastUser) ? DEFAULT_SOURCES : used });

      const prompt = [
        { role: "system", content: `${SYSTEM_PROMPT}\n\n${buildContext(chunks)}` },
        ...messages,
      ];
      const deltas = await generate(env, prompt);
      await send({ type: "TEXT_MESSAGE_START", messageId, role: "assistant" });
      for await (const delta of deltas) await send({ type: "TEXT_MESSAGE_CONTENT", messageId, delta });
      await send({ type: "TEXT_MESSAGE_END", messageId });
      await send({ type: "RUN_FINISHED", threadId, runId });
    } catch (e) {
      console.error("chat run failed", e);
      await send({ type: "RUN_ERROR", message: "The assistant is not available right now. Please try again.", code: "model_error" });
    } finally {
      await writer.close().catch(() => {});
    }
  };
  // waitUntil is not needed: the response stream stays open until run() ends.
  run();

  return new Response(readable, {
    headers: {
      "content-type": "text/event-stream; charset=utf-8",
      "cache-control": "no-store, no-transform",
      "x-content-type-options": "nosniff",
      ...cors(origin),
    },
  });
}

function sameKey(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/**
 * Admin route: POST /api/admin/ingest with the header x-ingest-key.
 * It loads the knowledge files into the AI Search instance through the Worker binding,
 * so no Cloudflare API token is needed. The route is off when INGEST_KEY is not set.
 */
export async function handleAdmin(
  request: Request,
  env: Env,
  loadKnowledge: () => Promise<Record<string, string>> = async () => (await import("./knowledge.ts")).KNOWLEDGE,
): Promise<Response> {
  const url = new URL(request.url);
  if (url.pathname !== "/api/admin/ingest" || !env.INGEST_KEY) return json({ error: "not_found" }, 404, null);
  if (request.method !== "POST") return json({ error: "method_not_allowed" }, 405, null);
  if (!sameKey(request.headers.get("x-ingest-key") ?? "", env.INGEST_KEY)) return json({ error: "unauthorized" }, 401, null);

  const knowledge = await loadKnowledge();
  let instance: any;
  let created = false;
  try {
    instance = env.AI_SEARCH.get(env.AI_SEARCH_INSTANCE);
    await instance.items.list();
  } catch {
    instance = await (env.AI_SEARCH as any).create({ id: env.AI_SEARCH_INSTANCE });
    created = true;
  }
  const uploaded: { key: string; id: string }[] = [];
  for (const [key, text] of Object.entries(knowledge)) {
    // Remove an older item with the same key, so the index holds one copy.
    const { result } = await instance.items.list({ search: key, per_page: 50 });
    for (const item of result ?? []) if (item.key === key) await instance.items.delete(item.id);
    const item = await instance.items.upload(key, text);
    uploaded.push({ key, id: item.id });
  }
  return json({ ok: true, created, uploaded }, 200, null);
}

export default {
  fetch: (request: Request, env: Env): Promise<Response> => {
    const path = new URL(request.url).pathname;
    if (path.startsWith("/api/admin/")) return handleAdmin(request, env);
    if (path === "/mcp" || path === "/api/chat/mcp") return handleMcp(request, env);
    if (path === "/api/chat/ask") return handleAsk(request, env);
    return handleChat(request, env);
  },
};
