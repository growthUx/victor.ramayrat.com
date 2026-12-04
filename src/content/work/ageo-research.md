---
title: A/GEO Research
summary: Research and news about AI search visibility (AEO and GEO), with a free AI Visibility Score scanner and Ask A/GEO, a chat assistant that answers from the site.
discipline: AI search research
kind: own
role: Founder and builder
period: 2026 to present
url: https://ageoresearch.com
urlLabel: ageoresearch.com
stack:
  - Cloudflare Pages
  - Cloudflare AI Search
  - Claude Haiku 5.5
  - Workers AI
  - Jev by TypeSafe
  - Turnstile
  - AI Gateway
order: 1
---

## What it is

I publish research and news about AI search visibility (AEO and GEO) at ageoresearch.com. The site has a free AI Visibility Score scanner and Ask A/GEO, a chat assistant.

## Ask A/GEO

I built the chat assistant on A/GEO Answers, a retrieval-augmented generation (RAG) answer engine. It answers only from the public pages of the site, with links to its sources.

- **Models.** Claude Haiku 5.5 writes the answers. Llama 3.3 70B on Cloudflare Workers AI is the backup. Jev, a TypeSafe judgment model, sorts each message, and code selects the route.
- **Retrieval.** Cloudflare AI Search with embeddings and hybrid search, page text in R2, and a BM25 keyword backup. GitHub Actions sends new page text to R2 on each publish.
- **Safety and cost.** Cloudflare Turnstile, AI Gateway rate and spend limits, HMAC-signed session tokens, message limits, an origin check, and an on/off switch.

## The build

The site is static HTML from a build script with no outside packages. It runs on Cloudflare Pages with Pages Functions, the Cache API, server-sent events, and AG-UI. It also uses Resend, Stripe Payment Links, JSON-LD schema, and llms.txt.

## Quality

I tested the site with Wrangler, mock model servers, and Playwright. axe-core found zero WCAG 2.2 AA issues on all 32 pages. The [colophon](https://ageoresearch.com/colophon/) lists the full tech stack.
