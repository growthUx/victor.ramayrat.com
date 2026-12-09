// Local test server. Serves the site from the repo root and runs the real chat handler
// with a mock model and a keyword search over chat/knowledge. No Cloudflare account needed.
// Run: node chat-worker/dev/mock-server.ts [port]
import http from "node:http";
import { readFileSync, readdirSync, existsSync, statSync } from "node:fs";
import { join, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { handleChat } from "../src/index.ts";
import { handleAsk, handleMcp } from "../src/agent.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const kdir = join(root, "chat", "knowledge");
const docs = readdirSync(kdir).filter((f) => f.endsWith(".md")).map((f) => ({ key: f, text: readFileSync(join(kdir, f), "utf8") }));
const chunks = docs.flatMap((d) => d.text.split(/\n(?=#{1,3} )/).map((t) => ({ key: d.key, text: t })));

const words = (s: string) => s.toLowerCase().match(/[a-z0-9/]{3,}/g) ?? [];
function search(q: string) {
  const qw = new Set(words(q));
  return chunks
    .map((c) => ({ c, score: words(c.text).filter((w) => qw.has(w)).length / Math.sqrt(words(c.text).length + 1) }))
    .filter((x) => x.score > 0).sort((a, b) => b.score - a.score).slice(0, 4)
    .map((x) => ({ text: x.c.text, item: { key: x.c.key }, score: x.score }));
}

const realFetch = globalThis.fetch;
globalThis.fetch = (async (u: any, init: any) => {
  if (String(u).startsWith("https://api.resend.com")) { console.log("MOCK EMAIL", init.body); return new Response("{}", { status: 200 }); }
  return realFetch(u, init);
}) as any;

const env: any = {
  CHAT_ENABLED: "true", AI_SEARCH_INSTANCE: "mock", AI_GATEWAY_ID: "mock", MODEL_PRIMARY: "mock",
  ALLOWED_ORIGINS: "http://localhost:*,http://127.0.0.1:*",
  RESEND_API_KEY: "mock",
  BOOKING_FROM: "chat@example.test", BOOKING_TO: "victor@example.test",
  AI_SEARCH: { get: () => ({ search: async (req: any) => ({ chunks: search(req.messages.at(-1).content) }) }) },
  AI: {
    async run(_m: string, input: any) {
      const ctx: string = input.messages[0].content;
      const first = ctx.slice(ctx.indexOf("CONTEXT\n") + 8).split("\n").slice(1).join(" ").replace(/[#*]/g, "").trim().slice(0, 260);
      const answer = ctx.includes("no matching content")
        ? "I do not have that information. You can ask Victor on [LinkedIn](https://linkedin.com/in/victorramayrat)."
        : `This is a **mock answer** from the test server. Top match: ${first}`;
      const enc = new TextEncoder();
      return new ReadableStream({
        async start(c) {
          for (const w of answer.split(/(?<= )/)) { c.enqueue(enc.encode(`data: ${JSON.stringify({ response: w })}\n\n`)); await new Promise((r) => setTimeout(r, 25)); }
          c.enqueue(enc.encode("data: [DONE]\n\n")); c.close();
        },
      });
    },
  },
};

const types: Record<string, string> = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".woff2": "font/woff2", ".svg": "image/svg+xml", ".pdf": "application/pdf", ".ico": "image/x-icon", ".txt": "text/plain", ".json": "application/json" };
const port = Number(process.argv[2] ?? 8765);

http.createServer(async (req, res) => {
  const url = new URL(req.url!, `http://localhost:${port}`);
  if (url.pathname.startsWith("/api/chat") || url.pathname === "/mcp") {
    const body = req.method === "POST" ? await new Promise<Buffer>((r) => { const b: Buffer[] = []; req.on("data", (d) => b.push(d)); req.on("end", () => r(Buffer.concat(b))); }) : undefined;
    const headers = new Headers(); for (const [k, v] of Object.entries(req.headers)) if (typeof v === "string") headers.set(k, v);
    const request = new Request(url, { method: req.method, headers, body });
    const handler =
      url.pathname === "/mcp" || url.pathname === "/api/chat/mcp"
        ? handleMcp
        : url.pathname === "/api/chat/ask"
          ? handleAsk
          : handleChat;
    const r = await handler(request, env);
    res.writeHead(r.status, Object.fromEntries(r.headers));
    if (r.body) { const rd = r.body.getReader(); for (;;) { const { done, value } = await rd.read(); if (done) break; res.write(value); } }
    return res.end();
  }
  let p = join(root, url.pathname === "/" ? "index.html" : decodeURIComponent(url.pathname));
  if (!existsSync(p) || statSync(p).isDirectory()) p = join(p, "index.html");
  if (!existsSync(p)) { res.writeHead(404); return res.end("not found"); }
  res.writeHead(200, { "content-type": types[extname(p)] ?? "application/octet-stream" });
  res.end(readFileSync(p));
}).listen(port, () => console.log(`mock site on http://localhost:${port}`));
