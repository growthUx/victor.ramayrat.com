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
