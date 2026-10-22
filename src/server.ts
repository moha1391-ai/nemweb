import "./lib/error-capture";

import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";

type ServerEntry = {
  fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> | Response;
};

let serverEntryPromise: Promise<ServerEntry> | undefined;

async function getServerEntry(): Promise<ServerEntry> {
  if (!serverEntryPromise) {
    serverEntryPromise = import("@tanstack/react-start/server-entry").then(
      (m) => (m.default ?? m) as ServerEntry,
    );
  }
  return serverEntryPromise;
}

// h3 swallows in-handler throws into a normal 500 Response with body
// {"unhandled":true,"message":"HTTPError"} — try/catch alone never fires for those.
async function normalizeCatastrophicSsrResponse(response: Response): Promise<Response> {
  if (response.status < 500) return response;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return response;

  const body = await response.clone().text();
  if (!isH3SwallowedErrorBody(body)) return response;

  console.error(consumeLastCapturedError() ?? new Error(`h3 swallowed SSR error: ${body}`));
  return new Response(renderErrorPage(), {
    status: 500,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

function isH3SwallowedErrorBody(body: string): boolean {
  try {
    const payload = JSON.parse(body) as { unhandled?: unknown; message?: unknown };
    return payload.unhandled === true && payload.message === "HTTPError";
  } catch {
    return false;
  }
}

// Booking reminders: checked every ten minutes while the server runs (one process on Render).
if (process.env["NODE_ENV"] === "production") {
  const remind = () =>
    import("./server/booking")
      .then((m) => m.sendReminders())
      .catch((e: unknown) => console.error("[booking] påmindelser fejlede:", e));
  setInterval(remind, 10 * 60_000).unref?.();
}

// Server function calls carry JSON (an uploaded image is at most a few MB as base64).
export const MAX_BODY_BYTES = 12 * 1024 * 1024;

// Headers every response gets. Pages may only be framed by our own pages (the editor previews).
export function withSecurityHeaders(request: Request, response: Response): Response {
  const url = new URL(request.url);
  const https = url.protocol === "https:" || request.headers.get("x-forwarded-proto") === "https";
  const set = (r: Response) => {
    const h = r.headers;
    h.set("X-Content-Type-Options", "nosniff");
    h.set("Referrer-Policy", "strict-origin-when-cross-origin");
    h.set("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=()");
    // The front page in preview is framed by Admin → Forside on the same host.
    // (also NemWeb's extra pages, /<page>?preview=true).
    const homePreview = !url.pathname.startsWith("/admin") && url.searchParams.has("preview");
    const admin = url.pathname.startsWith("/admin") || (url.hostname.startsWith("admin.") && !homePreview);
    h.set("X-Frame-Options", admin ? "DENY" : "SAMEORIGIN");
    if (!h.has("Content-Security-Policy"))
      h.set(
        "Content-Security-Policy",
        `frame-ancestors ${admin ? "'none'" : "'self'"}; base-uri 'self'; object-src 'none'`,
      );
    if (https) h.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
    return r;
  };
  try {
    return set(response);
  } catch {
    // Some responses have immutable headers; copy them into a new one.
    return set(new Response(response.body, response));
  }
}

function tooLarge(request: Request): boolean {
  if (request.method === "GET" || request.method === "HEAD") return false;
  const length = Number(request.headers.get("content-length") ?? 0);
  return length > MAX_BODY_BYTES;
}

export default {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    return withSecurityHeaders(request, await handle(request, env, ctx));
  },
};

async function handle(request: Request, env: unknown, ctx: unknown): Promise<Response> {
  if (tooLarge(request))
    return new Response("For stor forespørgsel.", {
      status: 413,
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  try {
    // Uploaded images are served straight from the database, outside the app router.
    if (new URL(request.url).pathname.startsWith("/media/")) {
      const { serveMedia } = await import("./server/media");
      const res = await serveMedia(request);
      if (res) return res;
    }
    const handler = await getServerEntry();
    const response = await handler.fetch(request, env, ctx);
    return await normalizeCatastrophicSsrResponse(response);
  } catch (error) {
    console.error(error);
    return new Response(renderErrorPage(), {
      status: 500,
      headers: { "content-type": "text/html; charset=utf-8" },
    });
  }
}
