// Retrieval and generation. The chat stream, the JSON ask endpoint, and the MCP
// endpoint all answer from this one path, so every surface gives the same facts.
import { SOURCES } from "./sources.ts";
import { SYSTEM_PROMPT, buildContext } from "./prompt.ts";
import type { Env } from "./env.ts";

export type Chunk = { source: string; title: string; url: string; text: string };
export type SourceLink = { title: string; url: string };

export async function* textDeltas(stream: ReadableStream<Uint8Array>): AsyncGenerator<string> {
  const reader = stream.getReader();
  const dec = new TextDecoder();
  let buf = "";
  const parse = (line: string): string => {
    if (!line.startsWith("data:")) return "";
    const data = line.slice(5).trim();
    if (!data || data === "[DONE]") return "";
    try {
      const j = JSON.parse(data);
      if (typeof j.response === "string") return j.response;
      const c = j.choices?.[0];
      if (typeof c?.delta?.content === "string") return c.delta.content;
      if (typeof c?.text === "string") return c.text;
    } catch { /* ignore partial lines */ }
    return "";
  };
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    let nl: number;
    while ((nl = buf.indexOf("\n")) >= 0) {
      const t = parse(buf.slice(0, nl).trim());
      buf = buf.slice(nl + 1);
      if (t) yield t;
    }
  }
  const t = parse(buf.trim());
  if (t) yield t;
}

export async function generate(env: Env, messages: unknown[]): Promise<AsyncGenerator<string>> {
  const models = [env.MODEL_PRIMARY, env.MODEL_FALLBACK].filter(Boolean) as string[];
  let lastErr: unknown;
  for (const model of models) {
    try {
      const res = await env.AI.run(
        model,
        { messages, stream: true, max_tokens: 700, temperature: 0.2 },
        { gateway: { id: env.AI_GATEWAY_ID } },
      );
      const stream: ReadableStream<Uint8Array> | null = res instanceof ReadableStream ? res : res?.body ?? null;
      if (!stream) throw new Error("model returned no stream");
      const gen = textDeltas(stream);
      const first = await gen.next(); // fail over before the first token
      if (first.done) throw new Error("model returned no text");
      return (async function* () { yield first.value; yield* gen; })();
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr ?? new Error("no model available");
}

/** Search AI Search with the last few turns, so a follow-up keeps its topic. */
export async function retrieve(env: Env, recent: { role: string; content: string }[]): Promise<Chunk[]> {
  try {
    const result = await env.AI_SEARCH.get(env.AI_SEARCH_INSTANCE).search({
      messages: recent,
      ai_search_options: { retrieval: { max_num_results: 6, match_threshold: 0.3 } },
    });
    return (result?.chunks ?? [])
      .map((c: any) => {
        const key = String(c?.item?.key ?? "").split("/").pop() ?? "";
        const s = SOURCES[key];
        return { source: s?.title ?? key, title: s?.title ?? key, url: s?.url ?? "", text: String(c?.text ?? "") };
      })
      .filter((c: Chunk) => c.text);
  } catch (e) {
    console.error("ai-search failed", e);
    return [];
  }
}

/** The unique source links of these chunks, in the order they came back. */
export function sourceLinks(chunks: Chunk[]): SourceLink[] {
  const seen = new Map<string, SourceLink>();
  for (const c of chunks) if (c.url && !seen.has(c.url)) seen.set(c.url, { title: c.title, url: c.url });
  return [...seen.values()];
}

/** One question in, one finished answer out. The agent endpoints use this. */
export async function answerOnce(
  env: Env,
  question: string,
): Promise<{ answer: string; sources: SourceLink[] }> {
  const chunks = await retrieve(env, [{ role: "user", content: question }]);
  const deltas = await generate(env, [
    { role: "system", content: `${SYSTEM_PROMPT}\n\n${buildContext(chunks)}` },
    { role: "user", content: question },
  ]);
  let answer = "";
  for await (const d of deltas) answer += d;
  return { answer: answer.trim(), sources: sourceLinks(chunks) };
}
