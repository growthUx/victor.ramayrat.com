import * as React from "react";
import { cn } from "@/lib/utils";

/** Chat message primitives in the shadcn style: a Message row holds a Bubble. */
export function Message({ role, className, ...props }: React.HTMLAttributes<HTMLDivElement> & { role: "user" | "assistant" }) {
  return <div data-role={role} className={cn("flex w-full", role === "user" ? "justify-end" : "justify-start", className)} {...props} />;
}

export function Bubble({ role, className, ...props }: React.HTMLAttributes<HTMLDivElement> & { role: "user" | "assistant" }) {
  return (
    <div
      className={cn(
        "max-w-[88%] text-[15px] leading-relaxed",
        role === "user" ? "rounded-2xl rounded-br-sm bg-ink px-3.5 py-2 text-white" : "py-1 text-ink",
        className,
      )}
      {...props}
    />
  );
}

export function Marker({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("flex items-center gap-2 font-mono text-[11px] tracking-wide text-mute", className)} {...props} />;
}

export function Typing() {
  return (
    <span className="inline-flex gap-1 py-2" aria-label="Assistant is typing" role="status">
      <i className="vc-dot size-1.5 rounded-full bg-mute" />
      <i className="vc-dot size-1.5 rounded-full bg-mute" />
      <i className="vc-dot size-1.5 rounded-full bg-mute" />
    </span>
  );
}
