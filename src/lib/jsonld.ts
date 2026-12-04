import graph from "@/data/jsonld.json";
import faq from "@/data/faq.json";
import { site } from "@/data/site";

const today = () => new Date().toISOString().slice(0, 10);

// Home page: the Person, the companies and the portfolio list.
export function personGraph() {
  return {
    "@context": graph["@context"],
    "@graph": graph["@graph"].map((node: Record<string, unknown>) =>
      node["@type"] === "ProfilePage"
        ? { ...node, name: site.title, dateModified: today() }
        : node,
    ),
  };
}

// FAQ page: the same questions and answers as the page, from one source.
export function faqPage() {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "@id": `${site.url}/faq#faq`,
    url: `${site.url}/faq`,
    isPartOf: { "@id": `${site.url}/#website` },
    mainEntity: faq.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: { "@type": "Answer", text: item.answer },
    })),
  };
}
