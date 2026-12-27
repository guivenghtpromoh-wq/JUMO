export interface Env {
  SUPABASE_URL: string;
}

const ALLOWED_ORIGINS = new Set([
  "https://jumo-vitrine.pages.dev",
  "https://82c370c0.jumo-vitrine.pages.dev",
]);
const ALLOWED_HEADERS = "apikey, authorization, content-type";
const ALLOWED_METHODS = "GET, POST, DELETE, OPTIONS";

function corsHeaders(origin: string | null): Headers {
  const headers = new Headers({
    "access-control-allow-methods": ALLOWED_METHODS,
    "access-control-allow-headers": ALLOWED_HEADERS,
    "access-control-max-age": "86400",
    "vary": "Origin",
  });
  if (origin && ALLOWED_ORIGINS.has(origin)) headers.set("access-control-allow-origin", origin);
  return headers;
}

function json(data: unknown, status = 200, origin: string | null = null): Response {
  const headers = corsHeaders(origin);
  headers.set("content-type", "application/json; charset=utf-8");
  headers.set("cache-control", "no-store");
  headers.set("x-content-type-options", "nosniff");
  headers.set("referrer-policy", "strict-origin-when-cross-origin");
  headers.set("x-frame-options", "DENY");
  return new Response(JSON.stringify(data), { status, headers });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin");

    if (url.pathname === "/api/media" && request.method === "OPTIONS") {
      if (!origin || !ALLOWED_ORIGINS.has(origin)) return json({ error: "Origin non autorisée." }, 403, origin);
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }

    if (request.method === "GET" && url.pathname === "/api/health") {
      return json({
        status: "ok",
        service: "jumo-api",
        runtime: "cloudflare-workers-nodejs-compatible",
        database: "supabase",
      }, 200, origin);
    }

    if (url.pathname === "/api/media" && (request.method === "POST" || request.method === "DELETE")) {
      if (!origin || !ALLOWED_ORIGINS.has(origin)) return json({ error: "Origin non autorisée." }, 403, origin);
      const upstream = new URL("/functions/v1/jumo-media", env.SUPABASE_URL);
      const headers = new Headers(request.headers);
      headers.delete("host");
      const upstreamResponse = await fetch(new Request(upstream, {
        method: request.method,
        headers,
        body: request.body,
        redirect: "manual",
      }));
      const responseHeaders = new Headers(upstreamResponse.headers);
      for (const [key, value] of corsHeaders(origin)) responseHeaders.set(key, value);
      responseHeaders.set("cache-control", "no-store");
      return new Response(upstreamResponse.body, {
        status: upstreamResponse.status,
        statusText: upstreamResponse.statusText,
        headers: responseHeaders,
      });
    }

    if (url.pathname.startsWith("/api/")) return json({ error: "Route API non disponible." }, 404, origin);
    return json({ error: "Not found" }, 404, origin);
  },
} satisfies ExportedHandler<Env>;
