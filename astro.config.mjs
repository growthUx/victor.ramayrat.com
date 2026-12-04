import { defineConfig, svgoOptimizer } from "astro/config";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  experimental: {
    svgOptimizer: svgoOptimizer(),
  },
  vite: {
    plugins: [tailwindcss()],
  },
  site: "https://victor.ramayrat.com",
  // Keep the old URL style: /work/orbytt/ and not /work/orbytt.html.
  trailingSlash: "ignore",
});
