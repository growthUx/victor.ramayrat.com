import * as React from "react";
import { HttpAgent, type Message as AgMessage } from "@ag-ui/client";
import { ArrowUp, Link2 } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Message, Bubble, Marker, Typing } from "@/components/ui/message";
import { TextShimmer } from "@/components/ui/text-shimmer";
import { Markdown } from "@/lib/markdown";
import { withUtm } from "@/lib/utils";

type Source = { title: string; url: string };
type Row = { id: string; role: "user" | "assistant"; content: string; sources?: Source[] };

const SUGGESTIONS = [
  "What does Victor do?",
  "Is Victor available for hire?",
  "What are Victor's rates?",
  "Which sites does Victor run?",
  "Book a meeting",
];

const MAX_CHARS = 500;

export function ChatDrawer({ container, endpoint, open, onOpenChange }: {
  container: HTMLElement; endpoint: string; open: boolean; onOpenChange: (o: boolean) => void;
}) {
  const [rows, setRows] = React.useState<Row[]>([]);
  const [input, setInput] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [status, setStatus] = React.useState("");
  const [error, setError] = React.useState("");
  const agentRef = React.useRef<HttpAgent | null>(null);
  const sourcesRef = React.useRef<Record<string, Source[]>>({});
  const scroller = React.useRef<HTMLDivElement>(null);
  const stick = React.useRef(true);
  const taRef = React.useRef<HTMLTextAreaElement>(null);

  if (!agentRef.current) agentRef.current = new HttpAgent({ url: endpoint, threadId: crypto.randomUUID() });

  React.useEffect(() => {
    const el = scroller.current;
    if (el && stick.current) el.scrollTop = el.scrollHeight;
  }, [rows, busy, status]);

  const send = async (text: string) => {
    const content = text.trim().slice(0, MAX_CHARS);
    if (!content || busy) return;
    const agent = agentRef.current!;
    setInput(""); setError(""); setBusy(true); setStatus(""); stick.current = true;
    const userMsg: AgMessage = { id: crypto.randomUUID(), role: "user", content };
    agent.addMessage(userMsg);
    let runSources: Source[] = [];
    const before = new Set(agent.messages.map((m) => m.id));
    const sync = (msgs: AgMessage[]) =>
      setRows(msgs.filter((m) => (m.role === "user" || m.role === "assistant") && typeof m.content === "string" && m.content)
        .map((m) => {
          // Attach this run's sources to the assistant message that this run created.
          if (m.role === "assistant" && !before.has(m.id) && runSources.length) sourcesRef.current[m.id] = runSources;
          return { id: m.id, role: m.role as "user" | "assistant", content: m.content as string, sources: sourcesRef.current[m.id] };
        }));
    sync([...agent.messages]);
    try {
      await agent.runAgent({ runId: crypto.randomUUID() }, {
        onMessagesChanged: ({ messages }) => sync([...messages]),
        onStepStartedEvent: ({ event }) => setStatus(event.stepName),
        onStepFinishedEvent: () => setStatus(""),
        onCustomEvent: ({ event }) => {
          if (event.name === "sources" && Array.isArray(event.value)) { runSources = event.value as Source[]; sync([...agent.messages]); }
        },
        onRunErrorEvent: ({ event }) => setError(event.message),
        onRunFailed: () => setError("The assistant is not available right now. Please try again."),
      });
    } catch {
      setError("The assistant is not available right now. Please try again.");
    } finally {
      sync([...agent.messages]);
      setBusy(false); setStatus("");
      taRef.current?.focus();
    }
  };

  const onKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void send(input); }
  };

  const last = rows[rows.length - 1];
  const waiting = busy && (!last || last.role === "user");

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent container={container} onOpenAutoFocus={(e) => { e.preventDefault(); taRef.current?.focus(); }} aria-describedby="vc-desc">
        <header className="shrink-0 border-b border-line px-5 pb-4 pt-5 pr-14">
          <SheetTitle className="font-title text-[24px] font-light italic leading-tight">Ask about Victor</SheetTitle>
          <SheetDescription id="vc-desc" className="mt-1 font-mono text-[11px] leading-snug tracking-wide text-mute">
            AI answers from Victor's CV and his sites. It can make mistakes.
          </SheetDescription>
        </header>

        <div
          ref={scroller}
          onScroll={(e) => { const el = e.currentTarget; stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 40; }}
          className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-5 py-5"
          aria-live="polite"
        >
          {rows.length === 0 && (
            <div className="space-y-3">
              <p className="text-[15px] text-mute">Try a question:</p>
              <div className="flex flex-col items-start gap-2">
                {SUGGESTIONS.map((s) => (
                  <button key={s} onClick={() => send(s)} className="rounded-full border border-line px-3.5 py-1.5 text-left text-[14px] transition-colors hover:bg-wash">{s}</button>
                ))}
              </div>
            </div>
          )}
          {rows.map((r) => (
            <Message key={r.id} role={r.role}>
              <Bubble role={r.role}>
                {r.role === "assistant" ? <Markdown text={r.content} /> : r.content}
                {r.role === "assistant" && r.sources && r.sources.length > 0 && !busy && (
                  <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
                    {r.sources.map((s) => (
                      <a key={s.url} href={withUtm(s.url)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-mono text-[11px] text-mute underline decoration-dotted underline-offset-4 hover:text-ink">
                        <Link2 className="size-3" aria-hidden="true" />{s.title}
                      </a>
                    ))}
                  </div>
                )}
              </Bubble>
            </Message>
          ))}
          {busy && status && <Marker><TextShimmer>{status + "…"}</TextShimmer></Marker>}
          {waiting && !status && <Typing />}
          {error && <p role="alert" className="font-mono text-[12px] text-red-700">{error}</p>}
        </div>

        <form onSubmit={(e) => { e.preventDefault(); void send(input); }} className="shrink-0 border-t border-line p-4">
          <div className="flex items-end gap-2 rounded-xl border border-line bg-white p-2 focus-within:border-ink">
            <textarea
              ref={taRef}
              value={input}
              onChange={(e) => setInput(e.target.value.slice(0, MAX_CHARS))}
              onKeyDown={onKey}
              rows={1}
              placeholder="Ask a question"
              aria-label="Your question"
              className="max-h-32 min-h-9 flex-1 bg-transparent px-2 py-1.5 text-[15px] placeholder:text-mute/70"
              style={{ fieldSizing: "content" } as React.CSSProperties}
            />
            <Button type="submit" size="icon" disabled={busy || !input.trim()} aria-label="Send question" className="size-9 shrink-0 rounded-lg">
              <ArrowUp className="size-4" />
            </Button>
          </div>
          <p className="mt-2 text-center font-mono text-[10px] tracking-wide text-mute">Answers come from public pages. Check the sources.</p>
        </form>
      </SheetContent>
    </Sheet>
  );
}
