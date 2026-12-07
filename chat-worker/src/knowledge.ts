// Knowledge files, bundled into the Worker as text. The admin ingest route uploads them to AI Search.
// wrangler.jsonc has a rule that loads *.md files as text.
import k0 from "../../chat/knowledge/01-cv.md";
import k1 from "../../chat/knowledge/02-victor-llms-txt.md";
import k2 from "../../chat/knowledge/03-growthux.md";
import k3 from "../../chat/knowledge/04-agentledgtm.md";
import k4 from "../../chat/knowledge/05-ageoresearch.md";
import k5 from "../../chat/knowledge/06-gtmmatters.md";
import k6 from "../../chat/knowledge/07-directcarehq.md";
import k7 from "../../chat/knowledge/08-socient.md";
import k8 from "../../chat/knowledge/09-localaipresence.md";
import k9 from "../../chat/knowledge/10-freightsolv.md";
import k10 from "../../chat/knowledge/11-availability-and-rates.md";

export const KNOWLEDGE: Record<string, string> = {
  "01-cv.md": k0 as unknown as string,
  "02-victor-llms-txt.md": k1 as unknown as string,
  "03-growthux.md": k2 as unknown as string,
  "04-agentledgtm.md": k3 as unknown as string,
  "05-ageoresearch.md": k4 as unknown as string,
  "06-gtmmatters.md": k5 as unknown as string,
  "07-directcarehq.md": k6 as unknown as string,
  "08-socient.md": k7 as unknown as string,
  "09-localaipresence.md": k8 as unknown as string,
  "10-freightsolv.md": k9 as unknown as string,
  "11-availability-and-rates.md": k10 as unknown as string,
};
