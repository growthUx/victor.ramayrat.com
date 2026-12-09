# Chat on victor.ramayrat.com

This branch adds a "Chat" link after LinkedIn. A click opens a side drawer. The drawer answers questions about Victor from his CV and his sites.

Nothing here is live until you do the steps in "Set up Cloudflare" and merge the branch.

## How it works

1. The browser loads `assets/chat/chat.js` only after the first hover, focus, or click on "Chat".
2. The drawer uses the AG-UI client (`@ag-ui/client`). It sends a POST request to `/api/chat` and reads a stream of AG-UI events.
3. The `victor-chat` Worker (`chat-worker/`) does this for each message:
   - It checks the origin, the rate limit, and the message size.
   - It searches the AI Search instance `victor-ramayrat` for the best chunks.
   - It sends the chunks and the chat history to Workers AI through AI Gateway. If the first model fails, it uses the fallback model.
   - It streams AG-UI events: `RUN_STARTED`, `STEP_*`, `CUSTOM` (sources), `TEXT_MESSAGE_*`, `RUN_FINISHED` or `RUN_ERROR`.
4. The system prompt tells the model to answer only from the retrieved text and to say "I do not have that information" when the text has no answer.

## Folders

| Folder | Content |
| --- | --- |
| `chat/knowledge/` | The text that the chat knows: the CV, the llms.txt profile, and one file for each of the 8 sites |
| `chat/scripts/ingest.mjs` | Uploads the knowledge files to AI Search |
| `chat-worker/` | The Worker, its tests, and a local mock server |
| `chat-ui/` | The React, Tailwind, and shadcn-style source of the drawer |
| `assets/chat/` | The built drawer (`chat.js`, `chat.css`). Cloudflare Pages serves it as is. No build step is needed. |

## Test it on your computer (no Cloudflare account needed)

```sh
node chat-worker/dev/mock-server.ts 8765
```

Open http://localhost:8765. The mock server runs the real Worker code with a fake model. Its answers are placeholders. The search is a simple keyword match over `chat/knowledge/`.

Run the Worker tests:

```sh
cd chat-worker && npm test
```

Rebuild the drawer after you change `chat-ui/src`:

```sh
cd chat-ui && npm install && npm run build
```

## Set up Cloudflare

Use the Cloudflare account victor@marketgrowth.io (account ID `7ba24483701aad5568d7f9db0d81c3f7`). It is already set in `chat-worker/wrangler.jsonc`.

1. **AI Gateway.** In the dashboard, create a gateway named `victor-chat`. Set a rate limit and a spend limit on it.
2. **AI Search instance.** Create an instance named `victor-ramayrat` in the `default` namespace:
   ```sh
   export CF_ACCOUNT_ID=...   # your account ID
   export CF_API_TOKEN=...    # needs AI Search: Edit and AI Search: Run
   node chat/scripts/ingest.mjs victor-ramayrat
   npx wrangler ai-search stats victor-ramayrat
   ```
   Wait until the stats show that all 11 files are indexed.
3. **Deploy the Worker.**
   ```sh
   cd chat-worker && npm install && npx wrangler deploy
   ```
4. **Route it to the site.** Add this route in `chat-worker/wrangler.jsonc`, then deploy again:
   ```jsonc
   "routes": [{ "pattern": "victor.ramayrat.com/api/chat*", "zone_name": "ramayrat.com" }]
   ```
   The `chat-endpoint` meta tag in `index.html` points to the `workers.dev` URL of the Worker. This works on the live site and on `*.pages.dev` previews, because the Worker allows both origins. A custom route (`victor.ramayrat.com/api/chat*`) is optional. If you add it, set the meta tag back to `/api/chat`.
5. **Test.** Open the branch preview, click "Chat", and ask the 4 starter questions.

## Settings (in `chat-worker/wrangler.jsonc`)

| Name | Use |
| --- | --- |
| `CHAT_ENABLED` | Set to `"false"` to turn the chat off at once |
| `MODEL_PRIMARY`, `MODEL_FALLBACK` | Workers AI model IDs. Check the current IDs in the Cloudflare model catalog before you deploy. A model on a third-party provider (for example Claude Haiku) also works through AI Gateway unified billing. |
| `ALLOWED_ORIGINS` | Origins that can call the Worker. `*` matches any characters. |
| `ratelimits` | 12 requests each minute for each IP address |

## Keep the knowledge current

The knowledge files are a snapshot from December 7, 2026. Prices, offers, and article lists change. Edit the files, run `ingest.mjs` again, and the chat uses the new text. The ingest script replaces the files that have the same name.

The chat says that the sites are the source of truth for prices.

## Known limits

- No Turnstile check yet. The chat uses an origin check, a per-IP rate limit, the AI Gateway limits, and a 500-character message limit.
- The chat says that Tradeshift was 2015 to 2016, as in the CV. growthux.com still shows 2017 to 2019. Update that page so the sites agree.
- The drawer uses shadcn-style parts that I wrote. The Arc UI AI Chat block is a Pro item and its source needs a Pro token. `chat-ui/src/arc-respond.ts` is an adapter for that block: `<AiChat respond={agUiRespond(endpoint)} />`. The Worker needs no change if you switch.
- Text shimmer is on the headline and on the "Searching sources" status. Both are CSS only. Both turn off when the visitor asks for reduced motion.
- The drawer script is about 175 KB when compressed. It loads only after the first interaction with the Chat link.


## Booking requests

When a visitor asks to book a meeting (or taps "Book a meeting"), the Worker runs a fixed flow. It does not use the model. It asks for a name, an email address, and the purpose. It then emails Victor.

- Code: `chat-worker/src/booking.ts`. The state comes from the message history, so the Worker keeps no data.
- Email: the Worker calls the Resend API (`https://api.resend.com/emails`). The sender is `BOOKING_FROM` and the recipient is `BOOKING_TO` (see `wrangler.jsonc`). The visitor's address is in `reply_to`.
- Setup: create a Resend API key. Store it with `npx wrangler secret put RESEND_API_KEY`. For a custom sender, verify the domain in Resend and set `BOOKING_FROM` to an address on it. Until then, `onboarding@resend.dev` works only for mail to the email address of your Resend account.
- If the email cannot be sent, the chat tells the visitor to write to victor@ramayrat.com.
- No request is stored. The email is the only record.


## Load the knowledge files without an API token

The Worker can load the files in `chat/knowledge/` into AI Search with its own binding. This needs no Cloudflare API token.

Generate the key, set it, use it once, drop it. Nothing is typed and nothing is
saved, so there is no key to keep anywhere:

```sh
cd chat-worker
KEY=$(openssl rand -hex 24)
printf '%s' "$KEY" | npx wrangler secret put INGEST_KEY
npx wrangler deploy
curl -X POST https://victor-chat.marketgrowth.workers.dev/api/admin/ingest -H "x-ingest-key: $KEY"
unset KEY
```

- Route: `POST /api/admin/ingest`. It is off when `INGEST_KEY` is not set. Without the right key it returns 401.
- It creates the `victor-ramayrat` instance if it is missing. For each file, it deletes the old item with the same key, then uploads the new text.
- Run the `curl` again after any change to a file in `chat/knowledge/`, and after `wrangler deploy`, because the files are bundled into the Worker.
- Use `printf '%s'` and not `echo` to pipe the key in. `echo` adds a newline, the secret then holds that newline, the header does not, and the route answers 401.
- The block above rotates the key on every run. That is the point: each ingest makes its own key, and the Worker only ever compares the header against the current secret. Anything that held the old key stops working, which is fine because nothing should hold it.
- The admin route stays on `workers.dev` on purpose. The site domain is served by Pages, and only `/mcp` and `/api/chat*` are forwarded to the Worker (see below). An admin route does not belong on the public domain anyway.
- `chat/scripts/ingest.mjs` does the same job from your computer, but needs `CF_API_TOKEN`.

## Agent endpoints

The drawer is for people. These two endpoints are for agents. They answer from the same AI Search instance, so every surface gives the same facts.

| Endpoint | Use |
| --- | --- |
| `GET /api/chat/ask?q=...` | One question, one JSON answer with `answer`, `sources`, and `contact` |
| `POST /mcp` (also `/api/chat/mcp`) | MCP over streamable HTTP, stateless. One tool: `ask_victor` |

- Code: `chat-worker/src/agent.ts`. Retrieval and the model call live in `chat-worker/src/rag.ts` and are shared with the drawer.
- Neither endpoint needs an `Origin` header, because an agent that calls from a server sends none. The origin check still guards `POST /api/chat`, which is what the drawer uses.
- Both use `AGENT_LIMITER`: 6 requests each minute for each IP address, keyed `agent:<ip>`, separate from the drawer's `RATE_LIMITER`.
- Set `AGENT_API_ENABLED` to `"false"` to turn both off and leave the drawer running.
- Neither one books a meeting and neither sends email. They only read. The JSON reply and the MCP instructions tell the agent how a person can reach Victor.
- The MCP endpoint answers one JSON-RPC call for each request and keeps no session. It opens no event stream, so `GET /mcp` returns 405. If a client ever needs a long-lived stream or server-to-client requests, the next step is the Cloudflare `agents` SDK with a Durable Object.

Test both on your computer:

```sh
node chat-worker/dev/mock-server.ts 8765
curl "http://localhost:8765/api/chat/ask?q=Is%20Victor%20available%20for%20hire"
curl -X POST http://localhost:8765/mcp -H "content-type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'
curl -X POST http://localhost:8765/mcp -H "content-type: application/json" \
  -d '{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"ask_victor","arguments":{"question":"Is Victor available for hire?"}}}'
```

The `routes` block in `chat-worker/wrangler.jsonc` serves them on the site domain, so they are at `https://victor.ramayrat.com/api/chat/ask` and `https://victor.ramayrat.com/mcp`. That is what `llms.txt` and the corner link in `index.html` give to agents. They also answer on `https://victor-chat.marketgrowth.workers.dev` for as long as the workers.dev subdomain is on.

### Why a Pages Function carries the pretty URLs

`wrangler deploy` registers the routes and reports them, but they do not run. `victor.ramayrat.com` is a Pages custom domain, and Pages answers a request on that hostname before a Worker route on the zone does. Both `/mcp` and `/api/chat/ask` returned the site's HTML after a successful deploy, which is how this was found.

So two Pages Functions forward those paths to the Worker:

| File | Catches |
| --- | --- |
| `functions/mcp.js` | `/mcp` |
| `functions/api/chat/[[path]].js` | `/api/chat`, `/api/chat/ask`, `/api/chat/mcp` |

They are plain JavaScript, they need no build step, and Pages picks up the `functions/` folder at the project root on the next deploy. The routes in `wrangler.jsonc` stay, because they are what answer on any hostname in the zone that Pages does not serve.

Two ways to drop the extra hop later, neither needed today: add a service binding from the Pages project to the `victor-chat` Worker and call it directly, which is a dashboard change; or move the site off Pages onto a Worker with static assets, which puts the site and these endpoints in one Worker and removes this whole class of problem.

The `chat-endpoint` meta tag in `index.html` still points at the workers.dev URL. That is on purpose: the same value works on the live site and on `*.pages.dev` previews. With the route in place you can set it to `/api/chat`, which drops the cross-origin call for the drawer.
