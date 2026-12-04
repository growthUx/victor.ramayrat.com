import { getCollection } from "astro:content";
import { site } from "@/data/site";

// Replaces the old static sitemap.xml. The /llms.txt entry stays, as before.
export async function GET() {
  const today = new Date().toISOString().slice(0, 10);
  const work = await getCollection("work");
  const paths = [
    "/",
    "/work",
    ...work.map((project) => `/work/${project.id}`),
    "/experience",
    "/about",
    "/faq",
    "/contact",
    "/llms.txt",
  ];
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paths
  .map(
    (path) =>
      `  <url>\n    <loc>${site.url}${path === "/" ? "/" : path}</loc>\n    <lastmod>${today}</lastmod>\n  </url>`,
  )
  .join("\n")}
</urlset>
`;
  return new Response(body, {
    headers: { "Content-Type": "application/xml; charset=utf-8" },
  });
}
