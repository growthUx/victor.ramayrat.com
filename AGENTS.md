# AGENTS.md

Guidance for AI agents working in this repository. This is the personal site
of Victor Ramayrat (victor.ramayrat.com). It is built on the Profolio X theme
(Astro 7 and Tailwind CSS 4) by Lexington.

## Commands

- `npm run dev`: dev server at `localhost:4321`. Restart it after changing
  `src/content.config.ts`.
- `npm run build`: static build into `dist/`. Run it before shipping.
- `npx astro check`: type check. It asks to install `@astrojs/check` and
  `typescript` the first time.

## Where things live

- `src/pages/`: routes only. Home, `work` (index and `[slug]`),
  `experience`, `about`, `faq`, `contact`, `404`, and `sitemap.xml.ts`.
- `src/components/<page>/`: the sections of each page, one file per section.
- `src/components/fundations/`: shared blocks (`Text`, `Button`, `ArrowLink`,
  `Wrapper`, `Motion`, head files).
- `src/data/site.ts`: contact facts, stats, tools, capabilities, experience
  roles, endorsements and the selected sites list. Change facts here.
- `src/data/faq.json`: the FAQ. The page and its FAQPage JSON-LD both read it.
- `src/data/jsonld.json`: the Person and organization graph for the home page.
- `src/content/work/*.md`: case studies. Schema in `src/content.config.ts`.
- `public/`: files served as is: `llms.txt`, `profile.json`, `robots.txt`,
  favicons, `og.png`, the CV PDF, and the private candidate pages
  (`/ac`, `/eve`, `/samba` and others). Candidate pages keep their own old
  styling and are `noindex`.

## Design rules (from the theme)

- White page, near-black ink, one red `accent` used small (a dot). Light only.
  Colors only through tokens in `src/styles/colors.css`.
- Switzer, medium weight displays with tight tracking. Sentence case. Grey
  `(Label)` in the left three columns, content in the right nine.
- Every section is `section > Wrapper`. No boxed cards. Lists are index rows
  with `border-t` on each row and `border-b` on the list.
- Links are never underlined outside prose. Text links use `ArrowLink`.
- Motion only through `data-split`, `data-reveal`, `data-parallax`,
  `data-fill`. Everything stays visible for reduced motion.

## Copy rules for this site

- Write in ASD-STE100 Simplified Technical English: short sentences, active
  voice, one idea per sentence.
- No em dashes. American English spelling.
- Do not use "machine". Do not use "ventures" as a noun.
- Do not add facts that are not on the old site, the CV, or in Victor's own
  words. No invented clients, numbers or dates.
