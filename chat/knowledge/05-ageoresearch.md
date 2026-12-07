---
title: A/GEO Research (ageoresearch.com)
source: https://ageoresearch.com
---
# A/GEO Research

A/GEO Research is a media publication and applied research lab for AI search visibility. It studies how AI answer engines find, trust, and cite brands, and the AI models behind them. The publisher is MarketGrowth CX LLC. Victor Ramayrat built the site and its chat assistant, Ask A/GEO.

Definitions on the site:
- AEO (answer engine optimization): make content easy for answer tools to read and cite.
- GEO (generative engine optimization): get AI tools such as ChatGPT and Gemini to mention and recommend a brand.

## Research
- LLM Watch: AI search studies with source, date, and sample. It lists 20 studies.
- LLM Watch Dashboard: models and leaderboards. It tracks 11 AI companies and 47 models.
- A November 10, 2026 insight on location studied 31,200 AI answers. ChatGPT changed sources by city and Gemini by country.

## Newsletter
A/GEO Research Weekly is free and sends one email a week. It has short notes on AI search studies and model releases, each with its source, and one weekly website task.

## Guides and free tools
- AI Visibility Playbook: free 89-page PDF with 16 workstreams.
- Local AI Presence Playbook: free 30-minute guide for business owners.
- AI Visibility Audit: 50-check self-audit, about 12 minutes.
- AI Visibility Score: scans a URL in about 20 seconds.
- AI Query Fan-out: shows the sub-queries a page misses.
- Schema Generator: JSON-LD for any page.
- A/GEO Schema Manager for WordPress: free plugin for schema and meta tags.
- A/GEO Answers: web app by private invite that combines the four tools in one account.
- PDF to Flipbook Maker: runs in the browser.

## Directory, skills, protocols
- Directory: 65 entries (AI visibility trackers, AI answer engines, AI crawler control, content and schema, model labs, decision models, agent memory, reinforcement learning).
- 27 open-source agent skills for SEO, AEO, GEO, and content work.
- 17 agent protocols, with six highlighted: MCP, Agent2Agent, AI Catalog, Universal Commerce Protocol, Web Bot Auth, and x402.

## Services and offers
- Professional services that apply the research to websites (AEO, GEO, SEO, citable content, lead-generating pages).
- Starter Package: $249, home page.
- Fractional AI Search and Content Growth Marketer: $5,000 per month.
- Free AI visibility check: queries AI answer engines with customer-style questions and emails a report.
- Partner program available.
- Jobs board: AEO, GEO, and AI search roles. Posting a role costs $99.

## Citation policy
Link to the finding and credit A/GEO Research, plus the original research team when you summarize their work.

## How Ask A/GEO is built (from Victor's CV)
Retrieval-augmented generation answer engine that answers only from the public pages of the site, with links to sources. Cloudflare AI Search with embeddings and hybrid search, page text in R2, and a BM25 keyword backup. Claude Haiku 5.5 writes answers, with Llama 3.3 70B on Cloudflare Workers AI as the backup. Jev, a TypeSafe judgment model, sorts each message. Safety and cost controls: Cloudflare Turnstile, AI Gateway rate and spend limits, HMAC-signed session tokens, message limits, an origin check, and an on/off switch. Cloudflare Pages, Pages Functions, server-sent events, and AG-UI.
