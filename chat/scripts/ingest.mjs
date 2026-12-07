#!/usr/bin/env node
// Uploads chat/knowledge/*.md to an AI Search instance (built-in storage).
// Usage: CF_ACCOUNT_ID=... CF_API_TOKEN=... node chat/scripts/ingest.mjs [instance-name]
// The token needs AI Search: Edit and AI Search: Run permissions.
import { readdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const account = process.env.CF_ACCOUNT_ID;
const token = process.env.CF_API_TOKEN;
const instance = process.argv[2] || process.env.AI_SEARCH_INSTANCE || "victor-ramayrat";
if (!account || !token) {
  console.error("Set CF_ACCOUNT_ID and CF_API_TOKEN.");
  process.exit(1);
}
const base = `https://api.cloudflare.com/client/v4/accounts/${account}/ai-search/namespaces/default/instances`;
const auth = { Authorization: `Bearer ${token}` };

async function api(url, init = {}) {
  const res = await fetch(url, { ...init, headers: { ...auth, ...(init.headers || {}) } });
  const body = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, body };
}

// 1. Create the instance if it does not exist.
const exists = await api(`${base}/${instance}`);
if (!exists.ok) {
  const made = await api(base, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ id: instance }),
  });
  if (!made.ok) {
    console.error("Could not create instance:", JSON.stringify(made.body));
    process.exit(1);
  }
  console.log(`Created instance ${instance}`);
}

// 2. Upload each knowledge file. Replace an item that has the same key.
const dir = join(dirname(fileURLToPath(import.meta.url)), "..", "knowledge");
const files = (await readdir(dir)).filter((f) => f.endsWith(".md")).sort();
for (const name of files) {
  const found = await api(`${base}/${instance}/items?key=${encodeURIComponent(name)}`);
  const old = found.body?.result?.[0];
  if (old?.id) {
    const del = await api(`${base}/${instance}/items/${old.id}`, { method: "DELETE" });
    if (!del.ok) console.warn(`  could not delete old ${name}:`, JSON.stringify(del.body));
  }
  const form = new FormData();
  form.append("file", new Blob([await readFile(join(dir, name))], { type: "text/markdown" }), name);
  const up = await api(`${base}/${instance}/items`, { method: "POST", body: form });
  console.log(`${up.ok ? "uploaded" : "FAILED  "} ${name}${up.ok ? "" : " " + JSON.stringify(up.body)}`);
  if (!up.ok) process.exitCode = 1;
}
console.log("Done. Check indexing with: npx wrangler ai-search stats " + instance);
