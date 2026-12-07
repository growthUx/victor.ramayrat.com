import * as React from "react";
import { withUtm } from "@/lib/utils";

// Small Markdown renderer: paragraphs, lists, bold, italic, code, and http(s) links. No raw HTML.
const inline = (text: string, key: string): React.ReactNode[] => {
  const out: React.ReactNode[] = [];
  const re = /(\*\*[^*]+\*\*|\[[^\]]+\]\(https?:\/\/[^\s)]+\)|`[^`]+`|\*[^*\s][^*]*\*)/g;
  let last = 0, m: RegExpExecArray | null, i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const t = m[0], k = `${key}-${i++}`;
    if (t.startsWith("**")) out.push(<strong key={k}>{t.slice(2, -2)}</strong>);
    else if (t.startsWith("[")) {
      const [, label, href] = /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/.exec(t)!;
      out.push(<a key={k} href={withUtm(href)} target="_blank" rel="noopener noreferrer" className="underline decoration-dotted underline-offset-4">{label}</a>);
    } else if (t.startsWith("`")) out.push(<code key={k} className="rounded bg-wash px-1 font-mono text-[13px]">{t.slice(1, -1)}</code>);
    else out.push(<em key={k}>{t.slice(1, -1)}</em>);
    last = m.index + t.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
};

export function Markdown({ text }: { text: string }) {
  const blocks = text.replace(/\r/g, "").split(/\n{2,}/);
  return (
    <>
      {blocks.map((b, bi) => {
        const lines = b.split("\n").filter((l) => l.trim());
        if (!lines.length) return null;
        if (lines.every((l) => /^\s*[-*]\s+/.test(l)))
          return <ul key={bi} className="my-2 list-disc space-y-1 pl-5">{lines.map((l, i) => <li key={i}>{inline(l.replace(/^\s*[-*]\s+/, ""), `${bi}-${i}`)}</li>)}</ul>;
        if (lines.every((l) => /^\s*\d+[.)]\s+/.test(l)))
          return <ol key={bi} className="my-2 list-decimal space-y-1 pl-5">{lines.map((l, i) => <li key={i}>{inline(l.replace(/^\s*\d+[.)]\s+/, ""), `${bi}-${i}`)}</li>)}</ol>;
        return <p key={bi} className="my-2 first:mt-0 last:mb-0">{lines.map((l, i) => <React.Fragment key={i}>{i > 0 && <br />}{inline(l, `${bi}-${i}`)}</React.Fragment>)}</p>;
      })}
    </>
  );
}
