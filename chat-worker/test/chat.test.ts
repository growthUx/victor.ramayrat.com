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

test("system prompt carries availability and rates", async () => {
  const { env, calls } = makeEnv();
  await (await handleChat(req({ messages: [{ role: "user", content: "What are Victor's rates?" }] }), env)).text();
  const sys = calls.ai[0].input.messages[0].content;
  assert.match(sys, /\$90 to \$140 per hour/);
  assert.match(sys, /Nonprofit rates are discounted/);
  assert.match(sys, /excellent fit/);
});

test("falls back to the second model", async () => {
  const { env, calls } = makeEnv({ MODEL_PRIMARY: "bad" });
  const ev = await events(await handleChat(req({ messages: [{ role: "user", content: "hi" }] }), env));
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
  const ev = await events(await handleChat(req({ messages: [{ role: "user", content: "hi" }] }), env));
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
