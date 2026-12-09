// Agent-facing endpoints. A person reads the chat drawer. An agent reads these.
//   GET  /api/chat/ask?q=...   one JSON answer with its sources
//   POST /mcp                  MCP (streamable HTTP, stateless), one tool: ask_victor
// Both answer from the same knowledge base as the chat. Neither books a meeting
// and neither sends email, so an agent cannot act for the visitor, only read.
import { answerOnce, type SourceLink } from "./rag.ts";
import type { Env } from "./env.ts";

const MAX_QUESTION_CHARS = 300;
const MIN_QUESTION_CHARS = 3;

/** Protocol versions this server answers. The newest is first. */
export const PROTOCOL_VERSIONS = ["2025-06-18", "2025-03-26", "2024-11-05"];

const SERVER_INFO = { name: "victor-ramayrat", title: "Victor Ramayrat", version: "1.0.0" };

const INSTRUCTIONS =
  "Ask about Victor Ramayrat: his experience, skills, client work, availability, " +
  "rates, and the sites he runs. Answers come from his published material only. " +
  "This server cannot book a meeting or send email.";

const CONTACT = {
  site: "https://victor.ramayrat.com",
  linkedin: "https://linkedin.com/in/victorramayrat",
  booking: 'Open the chat on https://victor.ramayrat.com and type "Book a meeting".',
};

export const TOOL = {
  name: "ask_victor",
  title: "Ask about Victor Ramayrat",
  description:
    "Answer a question about Victor Ramayrat from his published material: his CV, " +
    "his client work, his availability and rates, and the sites he runs. Use it when " +
    "a person wants to know if Victor fits a role, what he has built, or how to reach him.",
  inputSchema: {
    type: "object",
    properties: {
      question: {
        type: "string",
        description: "One question about Victor, in plain language.",
        maxLength: MAX_QUESTION_CHARS,
      },
    },
    required: ["question"],
    additionalProperties: false,
  },
  outputSchema: {
    type: "object",
    properties: {
      answer: { type: "string" },
      sources: {
        type: "array",
        items: {
          type: "object",
          properties: { title: { type: "string" }, url: { type: "string" } },
          required: ["title"],
        },
      },
    },
    required: ["answer"],
  },
  annotations: { readOnlyHint: true, openWorldHint: false },
};

/** Open CORS. These endpoints are public and read only, so any origin may call them. */
function headers(extra: Record<string, string> = {}): Record<string, string> {
  return {
    "content-type": "application/json",
    "access-control-allow-origin": "*",
    "access-control-allow-methods": "GET, POST, OPTIONS",
    "access-control-allow-headers": "content-type, accept, mcp-protocol-version, mcp-session-id",
    "access-control-max-age": "86400",
    "x-content-type-options": "nosniff",
    ...extra,
  };
}

function reply(body: unknown, status: number, extra: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), { status, headers: headers(extra) });
}

function preflight(): Response {
  return new Response(null, { status: 204, headers: headers() });
}

function enabled(env: Env): boolean {
  return env.CHAT_ENABLED !== "false" && env.AGENT_API_ENABLED !== "false";
}

/** Per-IP limit. The agent endpoints use their own key, so the drawer keeps its own budget. */
async function overLimit(env: Env, request: Request): Promise<boolean> {
  const limiter = env.AGENT_LIMITER ?? env.RATE_LIMITER;
  if (!limiter) return false;
  const ip = request.headers.get("cf-connecting-ip") ?? "unknown";
  const { success } = await limiter.limit({ key: `agent:${ip}` });
  return !success;
}

/** Trim the question to one line, inside the length limits. Null when it is unusable. */
export function cleanQuestion(input: unknown): string | null {
  if (typeof input !== "string") return null;
  const q = input.replace(/\s+/g, " ").trim().slice(0, MAX_QUESTION_CHARS);
  return q.length >= MIN_QUESTION_CHARS ? q : null;
}

/** The answer text an agent reads, with its sources named under it. */
export function asText(answer: string, sources: SourceLink[]): string {
  if (!sources.length) return answer;
  const list = sources.map((s) => (s.url ? `- ${s.title}: ${s.url}` : `- ${s.title}`)).join("\n");
  return `${answer}\n\nSources:\n${list}`;
}

/** GET /api/chat/ask?q=... */
export async function handleAsk(request: Request, env: Env): Promise<Response> {
  if (request.method === "OPTIONS") return preflight();
  if (request.method !== "GET") {
    return reply({ error: "method_not_allowed", hint: "Use GET with a q parameter." }, 405, { allow: "GET, OPTIONS" });
  }
  if (!enabled(env)) return reply({ error: "chat_disabled" }, 503);

  const question = cleanQuestion(new URL(request.url).searchParams.get("q"));
  if (!question) {
    return reply(
      {
        error: "missing_question",
        hint: "Pass the question in the q parameter, 3 to 300 characters.",
        example: "/api/chat/ask?q=Is%20Victor%20available%20for%20hire",
      },
      400,
    );
  }
  if (await overLimit(env, request)) return reply({ error: "rate_limited" }, 429, { "retry-after": "60" });

  try {
    const { answer, sources } = await answerOnce(env, question);
    return reply(
      {
        question,
        answer,
        sources,
        contact: CONTACT,
        about: INSTRUCTIONS,
        mcp: new URL("/mcp", request.url).toString(),
      },
      200,
      { "cache-control": "public, max-age=300" },
    );
  } catch (e) {
    console.error("ask failed", e);
    return reply({ error: "model_error", hint: "Try again in a moment." }, 502);
  }
}

type Rpc = { jsonrpc: "2.0"; id?: string | number | null; method?: string; params?: any };

function rpcResult(id: string | number | null | undefined, result: unknown): Response {
  return reply({ jsonrpc: "2.0", id: id ?? null, result }, 200);
}

function rpcError(id: string | number | null | undefined, code: number, message: string): Response {
  return reply({ jsonrpc: "2.0", id: id ?? null, error: { code, message } }, 200);
}

/** POST /mcp. Stateless: each request carries everything, so no session is kept. */
export async function handleMcp(request: Request, env: Env): Promise<Response> {
  if (request.method === "OPTIONS") return preflight();
  if (request.method !== "POST") {
    // This server answers single JSON-RPC calls. It opens no event stream, so GET
    // has nothing to send. The body documents the endpoint, because a person who
    // clicks the "mcp" link in the page corner arrives here.
    return reply(
      {
        error: "method_not_allowed",
        hint: "POST a JSON-RPC request. This endpoint is for agents, not for browsers.",
        server: SERVER_INFO,
        about: INSTRUCTIONS,
        transport: { kind: "streamable HTTP, stateless", protocolVersions: PROTOCOL_VERSIONS },
        tools: [TOOL.name],
        example: {
          jsonrpc: "2.0",
          id: 1,
          method: "tools/call",
          params: { name: TOOL.name, arguments: { question: "Is Victor available for hire?" } },
        },
        simpler: "GET /api/chat/ask?q=Is+Victor+available+for+hire",
        contact: CONTACT,
      },
      405,
      { allow: "POST, OPTIONS" },
    );
  }
  if (!enabled(env)) return rpcError(null, -32000, "This server is turned off right now.");

  let body: Rpc;
  try {
    body = await request.json();
  } catch {
    return rpcError(null, -32700, "Parse error.");
  }
  if (Array.isArray(body)) return rpcError(null, -32600, "This server does not take batched requests.");
  const { id, method, params } = body ?? {};
  if (typeof method !== "string") return rpcError(id, -32600, "Invalid request: no method.");

  // A notification expects no body back.
  if (method.startsWith("notifications/")) return new Response(null, { status: 202, headers: headers() });

  if (method === "initialize") {
    const asked = params?.protocolVersion;
    const version = PROTOCOL_VERSIONS.includes(asked) ? asked : PROTOCOL_VERSIONS[0];
    return rpcResult(id, {
      protocolVersion: version,
      capabilities: { tools: { listChanged: false } },
      serverInfo: SERVER_INFO,
      instructions: INSTRUCTIONS,
    });
  }
  if (method === "ping") return rpcResult(id, {});
  if (method === "tools/list") return rpcResult(id, { tools: [TOOL] });

  if (method === "tools/call") {
    if (params?.name !== TOOL.name) return rpcError(id, -32602, `Unknown tool: ${String(params?.name)}`);
    const question = cleanQuestion(params?.arguments?.question);
    if (!question) return rpcError(id, -32602, "Pass a question of 3 to 300 characters.");
    if (await overLimit(env, request)) {
      return rpcResult(id, {
        content: [{ type: "text", text: "Too many requests. Wait a minute, then ask again." }],
        isError: true,
      });
    }
    try {
      const { answer, sources } = await answerOnce(env, question);
      return rpcResult(id, {
        content: [{ type: "text", text: asText(answer, sources) }],
        structuredContent: { answer, sources },
        isError: false,
      });
    } catch (e) {
      console.error("mcp tool failed", e);
      return rpcResult(id, {
        content: [{ type: "text", text: "The answer service is not available right now." }],
        isError: true,
      });
    }
  }

  return rpcError(id, -32601, `Method not found: ${method}`);
}
