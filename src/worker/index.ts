export interface Env {
  SUPABASE_URL: string;
}

const JSON_HEADERS = {
  "content-type": "application/json; charset=utf-8",
  "cache-control": "no-store",
  "x-content-type-options": "nosniff",
  "referrer-policy": "strict-origin-when-cross-origin",
  "x-frame-options": "DENY",
};

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), { status, headers: JSON_HEADERS });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (request.method === "GET" && url.pathname === "/api/health") {
      return json({
        status: "ok",
        service: "jumo-api",
        runtime: "cloudflare-workers-nodejs-compatible",
        database: "supabase",
      });
    }

    if (url.pathname === "/api/media" && (request.method === "POST" || request.method === "DELETE")) {
      const upstream = new URL("/functions/v1/jumo-media", env.SUPABASE_URL);
      const headers = new Headers(request.headers);
      headers.delete("host");
      return fetch(new Request(upstream, { method: request.method, headers, body: request.body, redirect: "manual" }));
    }

    if (url.pathname.startsWith("/api/")) {
      return json({ error: "Route API non disponible." }, 404);
    }

    return json({ error: "Not found" }, 404);
  },
} satisfies ExportedHandler<Env>;
