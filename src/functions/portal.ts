// Server functions for the customer portal. Each handler checks the session itself.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { claimImpersonation } from "@/server/auth/service";
import { requestInfo, setSessionCookie } from "@/server/request";

// Second half of "log ind som kunde": turns the one-minute link from the admin into a
// portal session on the portal's own host.
export const portalClaimImpersonation = createServerFn({ method: "POST" })
  .validator(z.object({ token: z.string().min(10).max(200) }))
  .handler(async ({ data }) => {
    const token = await claimImpersonation(data.token, requestInfo());
    if (!token) return { ok: false as const };
    setSessionCookie("portal", token);
    return { ok: true as const };
  });
