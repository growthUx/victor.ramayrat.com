import { HttpAgent } from "@ag-ui/client";

/** Events that the Arc UI AI Chat block reads from its `respond` prop. */
export type ArcEvent =
  | { type: "text"; delta: string }
  | { type: "sources"; sources: { title: string; url: string }[] }
  | { type: "error"; message: string };

type Turn = { role: "user" | "assistant"; content: string };

/**
 * Drop-in `respond` for the Arc UI AI Chat block (Arc Pro, @uiarc-pro/ai-chat):
 *   <AiChat respond={agUiRespond(endpoint)} />
 * It sends the chat to the AG-UI endpoint and yields Arc events. The drawer in this folder does
 * not use it. It is here so that you can switch to the Arc block without changing the Worker.
 */
export function agUiRespond(endpoint: string) {
  const threadId = crypto.randomUUID();
  return async function* respond(messages: Turn[], opts: { signal?: AbortSignal } = {}): AsyncGenerator<ArcEvent> {
    const agent = new HttpAgent({ url: endpoint, threadId });
    agent.messages = messages.map((m) => ({ id: crypto.randomUUID(), role: m.role, content: m.content }));
    const queue: ArcEvent[] = [];
    let wake: (() => void) | null = null, done = false;
    const push = (e: ArcEvent) => { queue.push(e); wake?.(); };
    opts.signal?.addEventListener("abort", () => agent.abortRun());
    agent.runAgent({ runId: crypto.randomUUID() }, {
      onTextMessageContentEvent: ({ event }) => push({ type: "text", delta: event.delta }),
      onCustomEvent: ({ event }) => { if (event.name === "sources") push({ type: "sources", sources: event.value }); },
      onRunErrorEvent: ({ event }) => push({ type: "error", message: event.message }),
      onRunFailed: () => push({ type: "error", message: "The assistant is not available right now." }),
    }).finally(() => { done = true; wake?.(); });
    while (!done || queue.length) {
      if (!queue.length) await new Promise<void>((r) => (wake = r));
      wake = null;
      while (queue.length) yield queue.shift()!;
    }
  };
}
