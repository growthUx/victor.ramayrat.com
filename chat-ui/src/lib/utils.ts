import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
export function cn(...inputs: ClassValue[]) { return twMerge(clsx(inputs)); }

const UTM = "victor-ramayrat-com";
/** Add utm_source to external links that open in a new tab. Same-site links stay as they are. */
export function withUtm(href: string): string {
  try {
    const u = new URL(href);
    if (!/^https?:$/.test(u.protocol) || u.hostname === "victor.ramayrat.com") return href;
    if (!u.searchParams.has("utm_source")) u.searchParams.set("utm_source", UTM);
    return u.toString();
  } catch {
    return href;
  }
}
