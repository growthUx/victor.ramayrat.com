---
title: OpenAct
summary: An open source framework for agentic business apps on Cloudflare. It uses the Apache License 2.0.
discipline: Open source
kind: own
role: Creator
period: 2026 to present
url: https://openact.ing
urlLabel: openact.ing
stack:
  - Cloudflare Workers
  - D1
  - R2
  - Durable Objects
  - Vectorize
  - Workers AI
  - AI Gateway
  - Hono
  - React
  - Vite
  - shadcn/ui
  - Tailwind CSS
  - Resend
order: 2
---

## What it is

OpenAct is an open source framework for agentic business apps on Cloudflare. It uses the Apache License 2.0.

## Apps

A Projects app has Kanban, Gantt, and calendar views, an AI agent, and search. A Docs app has live editing, comments, and AI writing help. More apps install from GitHub with one command.

## Framework

The framework gives each app passwordless sign-in, multi-tenant companies, roles and permissions for each app, live updates, email, and files. Each app adds only its own features.

## The AI agent

The agent acts for a person. It never has more power than that person's role. Deletes and large changes wait for approval through AG-UI interrupts. The system logs each agent action.

## The build

The stack is Cloudflare Workers, D1, R2, Durable Objects, Vectorize, Workers AI, and AI Gateway. The API uses Hono. The front end uses React, Vite, shadcn/ui, and Tailwind CSS. Resend sends email. Jev by TypeSafe handles topic checks.
