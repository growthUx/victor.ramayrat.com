import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

// One collection: case studies. "client" is work for a client team,
// "own" is a platform that Victor built and runs.
const work = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/work" }),
  schema: z.object({
    title: z.string(),
    summary: z.string(),
    discipline: z.string(),
    kind: z.enum(["client", "own"]),
    role: z.string(),
    // Free text, for example "2026 to present". Leave out when unknown.
    period: z.string().optional(),
    url: z.url().optional(),
    urlLabel: z.string().optional(),
    stack: z.array(z.string()),
    order: z.number(),
  }),
});

export const collections = { work };
