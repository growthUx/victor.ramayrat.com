// Worker bindings and settings. The values live in wrangler.jsonc and in secrets.
export interface Env {
  AI: { run(model: string, input: unknown, options?: unknown): Promise<any> };
  AI_SEARCH: { get(id: string): { search(req: unknown): Promise<any> } };
  RATE_LIMITER?: { limit(o: { key: string }): Promise<{ success: boolean }> };
  CHAT_ENABLED?: string;
  AI_SEARCH_INSTANCE: string;
  AI_GATEWAY_ID: string;
  MODEL_PRIMARY: string;
  MODEL_FALLBACK?: string;
  ALLOWED_ORIGINS: string;
  RESEND_API_KEY?: string;
  INGEST_KEY?: string;
  BOOKING_FROM?: string;
  BOOKING_TO?: string;
  AGENT_LIMITER?: { limit(o: { key: string }): Promise<{ success: boolean }> };
  AGENT_API_ENABLED?: string;
}
