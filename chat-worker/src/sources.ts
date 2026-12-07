// Maps each uploaded knowledge file to a title and public URL for source links.
// An empty url means the file gives context to the model but shows no source chip.
export const SOURCES: Record<string, { title: string; url: string }> = {
  "01-cv.md": { title: "Victor's CV", url: "https://victor.ramayrat.com/victor-ramayrat-cv.pdf" },
  "02-victor-llms-txt.md": { title: "Victor Ramayrat profile", url: "" },
  "03-growthux.md": { title: "growthux.com", url: "" },
  "04-agentledgtm.md": { title: "AgentLedGTM", url: "https://agentledgtm.com" },
  "05-ageoresearch.md": { title: "A/GEO Research", url: "https://ageoresearch.com" },
  "06-gtmmatters.md": { title: "GTM Matters", url: "https://gtmmatters.com" },
  "07-directcarehq.md": { title: "DirectCare", url: "https://directcarehq.com" },
  "08-socient.md": { title: "Socient", url: "https://socient.net" },
  "09-localaipresence.md": { title: "Local AI Presence", url: "https://localaipresence.com" },
  "11-availability-and-rates.md": { title: "Work with Victor", url: "" },
  "10-freightsolv.md": { title: "FreightSolv", url: "https://freightsolv.com" },
};

/** Links shown under general answers: greetings, "who is Victor", "what does Victor do". */
export const DEFAULT_SOURCES: { title: string; url: string }[] = [
  { title: "Victor's CV", url: "https://victor.ramayrat.com/victor-ramayrat-cv.pdf" },
  { title: "OpenAct", url: "https://openact.ing" },
  { title: "A/GEO Research", url: "https://ageoresearch.com" },
  { title: "AgentLedGTM", url: "https://agentledgtm.com" },
  { title: "Orbytt", url: "https://orbytt.ai" },
  { title: "GTM Matters", url: "https://gtmmatters.com" },
];

const GREETING = /^(hi|hello|hey|hiya|howdy|yo|greetings|good (morning|afternoon|evening))\b[^?]{0,25}$/i;
const OVERVIEW =
  /\b(who is|who's) victor\b|\bwhat (does|do) victor( ramayrat)? do\b|\btell me (more )?about (victor|him)\b|\babout victor\b|\bintroduce (victor|him)\b|\bwhat can (you|i) ask\b|\bwhat can you do\b/i;

/** True for a greeting or a general question about Victor. */
export function isOverviewQuestion(text: string): boolean {
  const t = text.trim();
  return t.length <= 100 && (GREETING.test(t) || OVERVIEW.test(t));
}
