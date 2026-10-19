import { createStart, createCsrfMiddleware, createMiddleware } from "@tanstack/react-start";

import { renderErrorPage } from "./lib/error-page";

const errorMiddleware = createMiddleware().server(async ({ next }) => {
  try {
    return await next();
  } catch (error) {
    if (error != null && typeof error === "object" && "statusCode" in error) {
      throw error;
    }
    console.error(error);
    return new Response(renderErrorPage(), {
      status: 500,
      headers: { "content-type": "text/html; charset=utf-8" },
    });
  }
});

// In production the admin and portal live on their own subdomains, so their cookies
// are host-only there. Requests for /admin or /portal on the main domain are sent over.
const areaRedirectMiddleware = createMiddleware().server(async ({ next, request }) => {
  const base = process.env["VITE_PUBLIC_BASE_DOMAIN"];
  if (process.env["NODE_ENV"] === "production" && base) {
    const url = new URL(request.url);
    const match = /^\/(admin|portal)(\/.*)?$/.exec(url.pathname);
    if (match && (url.hostname === base || url.hostname === `www.${base}`)) {
      return new Response(null, { status: 308, headers: { location: `https://${match[1]}.${base}${match[2] ?? "/"}${url.search}` } });
    }
  }
  return next();
});

// Start installs this automatically when src/start.ts is absent; defining the
// file opts out, so re-add it explicitly to keep server functions protected
// from cross-site requests.
const csrfMiddleware = createCsrfMiddleware({
  filter: (ctx) => ctx.handlerType === "serverFn",
});

export const startInstance = createStart(() => ({
  requestMiddleware: [errorMiddleware, areaRedirectMiddleware, csrfMiddleware],
}));
