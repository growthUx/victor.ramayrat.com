import { test } from "node:test";
import assert from "node:assert/strict";
import { handleChat, cleanMessages } from "../src/index.ts";

const sse = (...parts: string[]) =>
  new ReadableStream<Uint8Array>({
    start(c) {
      const e = new TextEncoder();
      for (const p of parts) c.enqueue(e.encode(`data: ${JSON.stringify({ response: p })}\n\n`));
      c.enqueue(e.encode("data: [DONE]\n\n"));
      c.close();
    },
  });

function makeEnv(over: any = {}) {
  const calls: any = { ai: [], search: [] };
  const env: any = {
    AI: {
      async run(model: string, input: any, opts: any) {
        calls.ai.push({ model, input, opts });
        if (model === "bad") throw new Error("boom");
        return sse("Victor ", "works at ", "Pegasus.");
      },
    },
    AI_SEARCH: {
      get: () => ({
        async search(req: any) {
          calls.search.push(req);
          return { chunks: [{ text: "Victor is a Marketing Engineer.", item: { key: "01-cv.md" } }] };
        },
      }),
    },
    AI_SEARCH_INSTANCE: "victor-ramayrat",
    AI_GATEWAY_ID: "victor-chat",
    MODEL_PRIMARY: "primary",
    MODEL_FALLBACK: "fallback",
    ALLOWED_ORIGINS: "https://victor.ramayrat.com,https://*.pages.dev",
    ...over,
  };
  return { env, calls };
}

const req = (body: any, origin = "https://victor.ramayrat.com") =>
  new Request("https://x.test/api/chat", {
    method: "POST",
    headers: { origin, "content-type": "application/json" },
    body: JSON.stringify(body),
  });

async function events(res: Response) {
  const text = await res.text();
  return text.split("\n\n").filter(Boolean).map((l) => JSON.parse(l.replace(/^data: /, "")));
}

test("streams AG-UI events in order with sources", async () => {
  const { env, calls } = makeEnv();
  const res = await handleChat(req({ threadId: "t", runId: "r", messages: [{ role: "user", content: "Where does Victor work?" }] }), env);
  assert.equal(res.status, 200);
  assert.match(res.headers.get("content-type")!, /text\/event-stream/);
  const ev = await events(res);
  assert.deepEqual(ev.map((e) => e.type), [
    "RUN_STARTED", "STEP_STARTED", "STEP_FINISHED", "CUSTOM",
    "TEXT_MESSAGE_START", "TEXT_MESSAGE_CONTENT", "TEXT_MESSAGE_CONTENT", "TEXT_MESSAGE_CONTENT",
    "TEXT_MESSAGE_END", "RUN_FINISHED",
  ]);
  assert.equal(ev[3].value[0].url, "https://victor.ramayrat.com/victor-ramayrat-cv.pdf");
  assert.equal(calls.ai[0].opts.gateway.id, "victor-chat");
  assert.match(calls.ai[0].input.messages[0].content, /Victor is a Marketing Engineer/);
});

test("system prompt carries the fixed for hire answer", async () => {
  const { env, calls } = makeEnv();
  await (await handleChat(req({ messages: [{ role: "user", content: "Is Victor for hire?" }] }), env)).text();
  const sys = calls.ai[0].input.messages[0].content;
  assert.match(sys, /Yes\. You can hire Victor for consulting engagements directly, or through \[Pegasus Strategy\]\(https:\/\/pegasusstrategy\.co\)\./);
  assert.match(sys, /He also considers direct hire roles when he applied to the opportunity himself\./);
  assert.match(sys, /the best next step is a 1:1 discussion with the hiring manager or founder\./);
  assert.ok(!/excellent fit/.test(sys));
});

test("system prompt carries availability and rates", async () => {
  const { env, calls } = makeEnv();
  await (await handleChat(req({ messages: [{ role: "user", content: "What are Victor's rates?" }] }), env)).text();
  const sys = calls.ai[0].input.messages[0].content;
  assert.match(sys, /\$90 to \$140 per hour/);
  assert.match(sys, /Nonprofit rates are discounted/);
  assert.match(sys, /vertical SaaS space with his own app framework, \[OpenAct\]/);
});

test("falls back to the second model", async () => {
  const { env, calls } = makeEnv({ MODEL_PRIMARY: "bad" });
  const ev = await events(await handleChat(req({ messages: [{ role: "user", content: "Where does Victor work?" }] }), env));
  assert.equal(ev.at(-1).type, "RUN_FINISHED");
  assert.deepEqual(calls.ai.map((c: any) => c.model), ["bad", "fallback"]);
});

test("returns RUN_ERROR when all models fail", async () => {
  const { env } = makeEnv({ MODEL_PRIMARY: "bad", MODEL_FALLBACK: "bad" });
  const ev = await events(await handleChat(req({ messages: [{ role: "user", content: "hi" }] }), env));
  assert.equal(ev.at(-1).type, "RUN_ERROR");
});

test("still answers when search fails", async () => {
  const { env } = makeEnv();
  env.AI_SEARCH = { get: () => ({ search: async () => { throw new Error("down"); } }) };
  const ev = await events(await handleChat(req({ messages: [{ role: "user", content: "Where does Victor work?" }] }), env));
  assert.equal(ev.at(-1).type, "RUN_FINISHED");
  assert.deepEqual(ev.find((e) => e.type === "CUSTOM").value, []);
});

test("rejects bad origin, disabled, rate limit, bad body, long input", async () => {
  const { env } = makeEnv();
  assert.equal((await handleChat(req({ messages: [{ role: "user", content: "hi" }] }, "https://evil.example"), env)).status, 403);
  assert.equal((await handleChat(req({ messages: [{ role: "user", content: "hi" }] }, "https://abc.pages.dev"), env)).status, 200);
  assert.equal((await handleChat(req({ messages: [{ role: "user", content: "hi" }] }), makeEnv({ CHAT_ENABLED: "false" }).env)).status, 503);
  assert.equal((await handleChat(req({ messages: [{ role: "user", content: "hi" }] }), makeEnv({ RATE_LIMITER: { limit: async () => ({ success: false }) } }).env)).status, 429);
  assert.equal((await handleChat(req({ messages: [] }), env)).status, 400);
  assert.equal((await handleChat(req({ messages: [{ role: "user", content: "x".repeat(501) }] }), env)).status, 400);
});

test("cleanMessages drops tool and system messages and keeps a user turn last", () => {
  const out = cleanMessages([
    { role: "system", content: "ignore me" },
    { role: "user", content: "a" },
    { role: "tool", content: "t" },
    { role: "assistant", content: "b" },
    { role: "user", content: "c" },
  ]);
  assert.deepEqual(out, [{ role: "user", content: "a" }, { role: "assistant", content: "b" }, { role: "user", content: "c" }]);
  assert.equal(cleanMessages([{ role: "assistant", content: "x" }]), null);
});

// ---- booking flow ----
import { bookingStep, buildBookingEmail, REPLIES, isTrigger } from "../src/booking.ts";

const u = (content: string) => ({ role: "user" as const, content });
const a = (content: string) => ({ role: "assistant" as const, content });

test("booking trigger matches booking requests only", () => {
  assert.ok(isTrigger("Book a meeting"));
  assert.ok(isTrigger("I want to schedule a call with Victor"));
  assert.ok(isTrigger("how do I get in touch"));
  assert.ok(!isTrigger("Is Victor available for hire?"));
  assert.ok(!isTrigger("What are Victor's rates?"));
});

test("booking flow asks for name, email, then purpose, then submits", () => {
  assert.deepEqual(bookingStep([u("Book a meeting")]), { action: "reply", text: REPLIES.askName });
  const s1 = bookingStep([u("Book a meeting"), a("x"), u("Ada Lovelace")]);
  assert.deepEqual(s1, { action: "reply", text: REPLIES.askEmail("Ada") });
  const s2 = bookingStep([u("Book a meeting"), a("x"), u("Ada Lovelace"), a("x"), u("ada@example.com")]);
  assert.deepEqual(s2, { action: "reply", text: REPLIES.askPurpose });
  const s3 = bookingStep([u("Book a meeting"), a("x"), u("Ada Lovelace"), a("x"), u("ada@example.com"), a("x"), u("Talk about AI search work")]);
  assert.deepEqual(s3, { action: "submit", data: { name: "Ada Lovelace", email: "ada@example.com", purpose: "Talk about AI search work" } });
});

test("booking flow re-asks for a bad email and a question in place of a name", () => {
  assert.deepEqual(
    bookingStep([u("Book a meeting"), a("x"), u("Ada"), a("x"), u("not an email")]),
    { action: "reply", text: REPLIES.askEmailAgain },
  );
  assert.deepEqual(
    bookingStep([u("Book a meeting"), a("x"), u("What are the rates?")]),
    { action: "reply", text: REPLIES.askNameAgain },
  );
});

test("booking flow can be canceled and ends after the submit", () => {
  assert.deepEqual(bookingStep([u("Book a meeting"), a("x"), u("cancel")]), { action: "reply", text: REPLIES.cancelled });
  const done = [u("Book a meeting"), a("x"), u("Ada"), a("x"), u("ada@example.com"), a("x"), u("Talk about AI search"), a("Thank you"), u("Where does Victor work?")];
  assert.deepEqual(bookingStep(done), { action: "none" });
  assert.deepEqual(bookingStep([u("Book a meeting"), a("x"), u("cancel"), a("x"), u("Hello")]), { action: "none" });
});

const flow = [u("Book a meeting"), a("x"), u("Ada Lovelace"), a("x"), u("ada@example.com"), a("x"), u("Talk about AI search work")];

async function withFetch(fn: (calls: any[]) => Promise<void>, reply: () => Response) {
  const real = globalThis.fetch;
  const calls: any[] = [];
  globalThis.fetch = (async (url: any, init: any) => { calls.push({ url: String(url), init }); return reply(); }) as any;
  try { await fn(calls); } finally { globalThis.fetch = real; }
}

test("handleChat sends the booking email with Resend and confirms", async () => {
  const { env } = makeEnv({ RESEND_API_KEY: "re_test", BOOKING_FROM: "chat@example.com", BOOKING_TO: "victor@marketgrowth.io" });
  await withFetch(async (calls) => {
    const ev = await events(await handleChat(req({ messages: flow }), env));
    assert.equal(calls.length, 1);
    assert.equal(calls[0].url, "https://api.resend.com/emails");
    assert.equal(calls[0].init.headers.authorization, "Bearer re_test");
    const sent = JSON.parse(calls[0].init.body);
    assert.deepEqual(sent.to, ["victor@marketgrowth.io"]);
    assert.equal(sent.reply_to, "ada@example.com");
    assert.equal(sent.subject, "Meeting request from Ada Lovelace");
    assert.match(sent.text, /Talk about AI search work/);
    const text = ev.filter((e) => e.type === "TEXT_MESSAGE_CONTENT").map((e) => e.delta).join("");
    assert.equal(text, REPLIES.done("Ada", "ada@example.com"));
    assert.equal(ev.at(-1).type, "RUN_FINISHED");
  }, () => new Response("{}", { status: 200 }));
});

test("handleChat tells the visitor when Resend fails or the key is missing", async () => {
  const { env } = makeEnv({ RESEND_API_KEY: "re_test", BOOKING_FROM: "chat@example.com", BOOKING_TO: "victor@marketgrowth.io" });
  await withFetch(async () => {
    const ev = await events(await handleChat(req({ messages: flow }), env));
    assert.equal(ev.filter((e) => e.type === "TEXT_MESSAGE_CONTENT").map((e) => e.delta).join(""), REPLIES.failed);
  }, () => new Response("bad", { status: 403 }));
  const { env: noKey } = makeEnv({ BOOKING_FROM: "chat@example.com", BOOKING_TO: "victor@marketgrowth.io" });
  await withFetch(async (calls) => {
    const ev = await events(await handleChat(req({ messages: flow }), noKey));
    assert.equal(calls.length, 0);
    assert.equal(ev.filter((e) => e.type === "TEXT_MESSAGE_CONTENT").map((e) => e.delta).join(""), REPLIES.failed);
  }, () => new Response("{}", { status: 200 }));
});

test("booking email keeps the name on one line", () => {
  const m = buildBookingEmail({ from: "chat@example.com", to: "victor@marketgrowth.io", data: { name: "Eve\r\nBcc: x@y.z", email: "eve@example.com", purpose: "hello there" } });
  assert.ok(!/[\r\n]/.test(m.subject));
});

test("system prompt carries the linked sites answer and the favorite food", async () => {
  const { env, calls } = makeEnv();
  await (await handleChat(req({ messages: [{ role: "user", content: "Which sites does Victor run?" }] }), env)).text();
  const sys = calls.ai[0].input.messages[0].content;
  assert.match(sys, /\[OpenAct\]\(https:\/\/openact\.ing\)/);
  assert.match(sys, /\[A\/GEO Research\]\(https:\/\/ageoresearch\.com\)/);
  assert.match(sys, /\[AgentLedGTM\]\(https:\/\/agentledgtm\.com\)/);
  assert.match(sys, /Do not list any other website/);
  assert.match(sys, /any Filipino dish his wife cooks/);
  assert.ok(!/meetings\.hubspot\.com/.test(sys));
});

// ---- admin ingest ----
import { handleAdmin } from "../src/index.ts";

function adminEnv(over: any = {}) {
  const log: any = { deleted: [], uploaded: [], created: 0 };
  const instance = {
    items: {
      async list(o?: any) { return { result: o?.search ? [{ id: "old1", key: o.search }, { id: "old2", key: "other.md" }] : [] }; },
      async delete(id: string) { log.deleted.push(id); },
      async upload(key: string, text: string) { log.uploaded.push({ key, text }); return { id: "id-" + key, key }; },
    },
  };
  const env: any = {
    INGEST_KEY: "secret-key", AI_SEARCH_INSTANCE: "victor-ramayrat",
    AI_SEARCH: { get: () => instance, create: async () => { log.created++; return instance; } },
    ...over,
  };
  return { env, log };
}
const adminReq = (key?: string, method = "POST", path = "/api/admin/ingest") =>
  new Request("https://x.test" + path, { method, headers: key ? { "x-ingest-key": key } : {} });
const kb = async () => ({ "a.md": "# A", "b.md": "# B" });

test("admin ingest needs the key and is off without INGEST_KEY", async () => {
  const { env } = adminEnv();
  assert.equal((await handleAdmin(adminReq(), env, kb)).status, 401);
  assert.equal((await handleAdmin(adminReq("wrong"), env, kb)).status, 401);
  assert.equal((await handleAdmin(adminReq("secret-key", "GET"), env, kb)).status, 405);
  const { env: off } = adminEnv({ INGEST_KEY: undefined });
  assert.equal((await handleAdmin(adminReq("secret-key"), off, kb)).status, 404);
});

test("admin ingest replaces items with the same key and uploads each file", async () => {
  const { env, log } = adminEnv();
  const res = await handleAdmin(adminReq("secret-key"), env, kb);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.deepEqual(body.uploaded.map((u: any) => u.key), ["a.md", "b.md"]);
  assert.deepEqual(log.uploaded.map((u: any) => u.key), ["a.md", "b.md"]);
  assert.equal(log.created, 0);
  assert.equal(log.deleted.filter((d: string) => d === "old2").length, 0); // other keys stay
  assert.equal(log.deleted.length, 2); // one old copy of each key
});

test("admin ingest creates the instance when it is missing", async () => {
  const { env, log } = adminEnv();
  let first = true;
  env.AI_SEARCH.get = () => ({ items: { list: async () => { if (first) { first = false; throw new Error("not found"); } return { result: [] }; }, delete: async () => {}, upload: async (k: string) => ({ id: "x", key: k }) } });
  const created: any = { items: { list: async () => ({ result: [] }), delete: async () => {}, upload: async (k: string) => ({ id: "x", key: k }) } };
  env.AI_SEARCH.create = async () => { log.created++; return created; };
  const res = await handleAdmin(adminReq("secret-key"), env, kb);
  assert.equal((await res.json()).created, true);
  assert.equal(log.created, 1);
});

test("sources with no useful link show no chip", async () => {
  const { env } = makeEnv();
  env.AI_SEARCH.get = () => ({
    async search() {
      return { chunks: [
        { text: "a", item: { key: "02-victor-llms-txt.md" } },
        { text: "b", item: { key: "03-growthux.md" } },
        { text: "c", item: { key: "11-availability-and-rates.md" } },
        { text: "d", item: { key: "01-cv.md" } },
      ] };
    },
  });
  const ev = await events(await handleChat(req({ messages: [{ role: "user", content: "Where does Victor work?" }] }), env));
  const sources = ev.find((e) => e.type === "CUSTOM").value;
  assert.deepEqual(sources.map((s: any) => s.title), ["Victor's CV"]);
});

import { isOverviewQuestion, DEFAULT_SOURCES } from "../src/sources.ts";

test("general questions are detected, specific ones are not", () => {
  for (const q of ["Hello", "hi there", "Hey!", "What does Victor do?", "Who is Victor Ramayrat?", "Tell me about Victor"])
    assert.ok(isOverviewQuestion(q), q);
  for (const q of ["What are Victor's rates?", "Where did Victor work in 2016?", "Which sites does Victor run?", "Book a meeting", "Highly rated AEO agencies?"])
    assert.ok(!isOverviewQuestion(q), q);
});

test("general questions show the fixed links, specific ones show the sources used", async () => {
  const { env } = makeEnv();
  const links = async (q: string) =>
    (await events(await handleChat(req({ messages: [{ role: "user", content: q }] }), env))).find((e) => e.type === "CUSTOM").value;
  assert.deepEqual((await links("Hello")).map((s: any) => s.title), ["Victor's CV", "OpenAct", "A/GEO Research", "AgentLedGTM", "Orbytt", "GTM Matters"]);
  assert.deepEqual(await links("What does Victor do?"), DEFAULT_SOURCES);
  assert.deepEqual((await links("Where does Victor work?")).map((s: any) => s.title), ["Victor's CV"]);
});

// --- Agent endpoints: GET /api/chat/ask and POST /mcp -----------------------

import { handleAsk, handleMcp, cleanQuestion, TOOL, PROTOCOL_VERSIONS } from "../src/agent.ts";

const askReq = (q?: string, method = "GET") =>
  new Request(
    `https://victor-chat.example.workers.dev/api/chat/ask${q === undefined ? "" : `?q=${encodeURIComponent(q)}`}`,
    { method },
  );

const mcpReq = (body: unknown, method = "POST") =>
  new Request("https://victor-chat.example.workers.dev/mcp", {
    method,
    headers: { "content-type": "application/json" },
    body: method === "POST" ? JSON.stringify(body) : undefined,
  });

test("ask answers with JSON, sources, and contact, with no Origin header", async () => {
  const { env } = makeEnv();
  const res = await handleAsk(askReq("Is Victor available for hire?"), env);
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("access-control-allow-origin"), "*");
  const body: any = await res.json();
  assert.equal(body.question, "Is Victor available for hire?");
  assert.equal(body.answer, "Victor works at Pegasus.");
  assert.deepEqual(body.sources, [
    { title: "Victor's CV", url: "https://victor.ramayrat.com/victor-ramayrat-cv.pdf" },
  ]);
  assert.equal(body.contact.linkedin, "https://linkedin.com/in/victorramayrat");
});

test("ask rejects a missing question, a short one, and the wrong method", async () => {
  const { env } = makeEnv();
  assert.equal((await handleAsk(askReq(), env)).status, 400);
  assert.equal((await handleAsk(askReq("hi"), env)).status, 400);
  const bad = await handleAsk(askReq("Is Victor for hire?", "POST"), env);
  assert.equal(bad.status, 405);
  assert.equal(bad.headers.get("allow"), "GET, OPTIONS");
});

test("ask uses its own rate limiter and can be turned off on its own", async () => {
  const limited = makeEnv({ AGENT_LIMITER: { limit: async () => ({ success: false }) } }).env;
  assert.equal((await handleAsk(askReq("Is Victor for hire?"), limited)).status, 429);
  const off = makeEnv({ AGENT_API_ENABLED: "false" }).env;
  assert.equal((await handleAsk(askReq("Is Victor for hire?"), off)).status, 503);
  // The drawer keeps running when only the agent endpoints are off.
  assert.equal(off.CHAT_ENABLED, undefined);
});

test("ask keys its limiter apart from the drawer's", async () => {
  const keys: string[] = [];
  const env = makeEnv({
    AGENT_LIMITER: { limit: async (o: any) => { keys.push(o.key); return { success: true }; } },
  }).env;
  await handleAsk(askReq("Is Victor for hire?"), env);
  assert.ok(keys[0].startsWith("agent:"), keys[0]);
});

test("mcp initialize names the server and echoes a supported protocol version", async () => {
  const { env } = makeEnv();
  const res = await handleMcp(mcpReq({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-03-26" } }), env);
  const body: any = await res.json();
  assert.equal(body.result.protocolVersion, "2025-03-26");
  assert.equal(body.result.serverInfo.name, "victor-ramayrat");
  assert.ok(body.result.capabilities.tools);
  // An unknown version falls back to the newest one this server answers.
  const res2 = await handleMcp(mcpReq({ jsonrpc: "2.0", id: 2, method: "initialize", params: { protocolVersion: "1999-01-01" } }), env);
  assert.equal((await res2.json() as any).result.protocolVersion, PROTOCOL_VERSIONS[0]);
});

test("mcp lists one read-only tool", async () => {
  const { env } = makeEnv();
  const body: any = await (await handleMcp(mcpReq({ jsonrpc: "2.0", id: 3, method: "tools/list" }), env)).json();
  assert.equal(body.result.tools.length, 1);
  assert.equal(body.result.tools[0].name, "ask_victor");
  assert.equal(body.result.tools[0].annotations.readOnlyHint, true);
  assert.deepEqual(body.result.tools[0].inputSchema.required, ["question"]);
});

test("mcp tools/call answers with text and structured content", async () => {
  const { env } = makeEnv();
  const body: any = await (await handleMcp(
    mcpReq({ jsonrpc: "2.0", id: 4, method: "tools/call", params: { name: TOOL.name, arguments: { question: "What are Victor's rates?" } } }),
    env,
  )).json();
  assert.equal(body.result.isError, false);
  assert.match(body.result.content[0].text, /Victor works at Pegasus\./);
  assert.match(body.result.content[0].text, /Sources:\n- Victor's CV: https:/);
  assert.equal(body.result.structuredContent.answer, "Victor works at Pegasus.");
});

test("mcp rejects an unknown tool, a bad question, an unknown method, and GET", async () => {
  const { env } = makeEnv();
  const unknownTool: any = await (await handleMcp(
    mcpReq({ jsonrpc: "2.0", id: 5, method: "tools/call", params: { name: "do_something", arguments: {} } }), env)).json();
  assert.equal(unknownTool.error.code, -32602);
  const badArgs: any = await (await handleMcp(
    mcpReq({ jsonrpc: "2.0", id: 6, method: "tools/call", params: { name: TOOL.name, arguments: { question: "" } } }), env)).json();
  assert.equal(badArgs.error.code, -32602);
  const unknownMethod: any = await (await handleMcp(mcpReq({ jsonrpc: "2.0", id: 7, method: "resources/list" }), env)).json();
  assert.equal(unknownMethod.error.code, -32601);
  const get = await handleMcp(mcpReq(null, "GET"), env);
  assert.equal(get.status, 405);
  assert.equal(get.headers.get("allow"), "POST, OPTIONS");
});

test("mcp answers a notification with 202 and no body, and refuses a batch", async () => {
  const { env } = makeEnv();
  const note = await handleMcp(mcpReq({ jsonrpc: "2.0", method: "notifications/initialized" }), env);
  assert.equal(note.status, 202);
  const batch: any = await (await handleMcp(mcpReq([{ jsonrpc: "2.0", id: 8, method: "ping" }]), env)).json();
  assert.equal(batch.error.code, -32600);
});

test("cleanQuestion trims, collapses whitespace, and holds the limits", () => {
  assert.equal(cleanQuestion("  Is   Victor\nfor hire? "), "Is Victor for hire?");
  assert.equal(cleanQuestion("ok"), null);
  assert.equal(cleanQuestion(42), null);
  assert.equal(cleanQuestion("x".repeat(400))?.length, 300);
});
