import * as React from "react";
import { cn } from "@/lib/utils";

type Tag = "span" | "p" | "div" | "h2" | "h3" | "h4";

/** Text shimmer with the same props as the Arc UI component (children, active, duration, as, className, id).
 *  It uses CSS only, so it adds no JavaScript dependency. */
export function TextShimmer({ children, active = true, duration = 1.8, as: Tag = "span", className, id }: {
  children: string; active?: boolean; duration?: number; as?: Tag; className?: string; id?: string;
}) {
  return (
    <Tag id={id} data-active={active} className={cn("vc-shimmer", className)} style={{ ["--vc-shimmer-duration" as string]: `${duration}s` }}>
      {children}
    </Tag>
  );
}
