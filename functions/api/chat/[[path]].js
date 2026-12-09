// /api/chat and everything under it on the site answers from the victor-chat Worker.
//
// This hostname is a Cloudflare Pages custom domain. Pages answers the request
// before any Worker route on the zone, so the routes in chat-worker/wrangler.jsonc
// do not run here, even though the deploy reports them. This function forwards
// the request to the Worker instead, which is what keeps the URL that llms.txt
// and the page corner give to agents working.
//
// The Worker reads cf-connecting-ip for its per-IP limit. Cloudflare keeps that
// header on this subrequest. A service binding from this Pages project to the
// Worker would drop the extra hop, and needs a dashboard change.
const WORKER = "https://victor-chat.marketgrowth.workers.dev";

export async function onRequest({ request }) {
  const url = new URL(request.url);
  return fetch(new Request(WORKER + url.pathname + url.search, request));
}
