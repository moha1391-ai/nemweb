// Request context helpers for server functions: cookies, client IP and access guards.
import { deleteCookie, getCookie, getRequestHeader, getRequestIP, getRequestProtocol, setCookie, setResponseStatus } from "@tanstack/react-start/server";
import { getSession, SESSION_TTL_MS, type ActiveSession, type Area, type RequestInfo } from "./auth/service";

// Separate cookies per area. In production they are host-only on admin.<domain> and
// portal.<domain>, so a portal cookie is never even sent to the admin.
export const COOKIE: Record<Area, string> = { admin: "nw_admin", portal: "nw_portal" };

// The client IP feeds the login rate limit, so it must not be something the client can
// choose. Behind a proxy (Render, Railway, Fly …) the proxy appends the real address as the
// last X-Forwarded-For entry; anything before it may be forged. On Cloudflare set
// IP_HEADER=cf-connecting-ip, which only Cloudflare itself can set.
export function clientIp(header: string | undefined, forwardedFor: string | undefined, socketIp: string | undefined): string | null {
  if (header) return header.trim() || null;
  const last = forwardedFor?.split(",").map((s) => s.trim()).filter(Boolean).pop();
  return last ?? socketIp ?? null;
}

export function requestInfo(): RequestInfo {
  const named = process.env["IP_HEADER"];
  const ip = clientIp(named ? getRequestHeader(named) : undefined, getRequestHeader("x-forwarded-for"), getRequestIP());
  return { ip, userAgent: getRequestHeader("user-agent") ?? null };
}

export function setSessionCookie(area: Area, token: string) {
  setCookie(COOKIE[area], token, {
    httpOnly: true,
    secure: getRequestProtocol() === "https",
    sameSite: area === "admin" ? "strict" : "lax",
    path: "/",
    maxAge: Math.floor(SESSION_TTL_MS[area] / 1000),
  });
}

export function clearSessionCookie(area: Area) {
  deleteCookie(COOKIE[area], { path: "/" });
}

export const sessionToken = (area: Area) => getCookie(COOKIE[area]);

export class HttpError extends Error {
  constructor(
    public statusCode: number,
    message: string,
  ) {
    super(message);
  }
}

// Every admin server function starts with this. Checked on the server; hiding a
// button in the UI is never the protection.
export async function requireAdmin(): Promise<ActiveSession> {
  const s = await getSession(sessionToken("admin"), "admin");
  if (!s) {
    setResponseStatus(401);
    throw new HttpError(401, "Log ind som administrator.");
  }
  return s;
}

export async function requireCustomer(): Promise<ActiveSession> {
  const s = await getSession(sessionToken("portal"), "portal");
  if (!s) {
    setResponseStatus(401);
    throw new HttpError(401, "Log ind for at fortsætte.");
  }
  return s;
}
