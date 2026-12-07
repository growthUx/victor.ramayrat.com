import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// Builds one script and one stylesheet into ../assets/chat so Cloudflare Pages needs no build step.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { "@": new URL("./src", import.meta.url).pathname } },
  define: { "process.env.NODE_ENV": JSON.stringify("production") },
  build: {
    outDir: "../assets/chat",
    emptyOutDir: true,
    cssCodeSplit: false,
    lib: { entry: "src/main.tsx", formats: ["iife"], name: "VictorChat", fileName: () => "chat.js", cssFileName: "chat" },
    rollupOptions: { output: { inlineDynamicImports: true } },
  },
});
