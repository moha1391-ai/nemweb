// Public configuration read by the marketing pages and the wizard. Contains no secrets.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { getAllSettings } from "@/server/settings";
import { logConsent } from "@/server/consent";
import { submitContact } from "@/server/contact";
import { requestInfo } from "@/server/request";
import { getPublishedSite } from "@/server/sites";
import { listSiteReviews } from "@/server/reviews";

export const getPublicConfig = createServerFn({ method: "GET" }).handler(async () => {
  const s = await getAllSettings();
  return {
    plans: s["pricing.plans"],
    templateOverrides: s["templates.overrides"],
    features: { signup: s["features.signup"], reviews: s["features.reviews"] },
    cookiePolicyVersion: s["cookies.policyVersion"],
  };
});

export const recordConsent = createServerFn({ method: "POST" })
  .validator(
    z.object({
      siteId: z.string().min(4).max(64).nullable(),
      consentId: z.string().uuid(),
      categories: z.object({ statistics: z.boolean(), marketing: z.boolean() }),
      policyVersion: z.string().min(1).max(40),
    }),
  )
  .handler(async ({ data }) => {
    await logConsent(data);
    return { ok: true };
  });

// A published customer site, for /site/<slug>. Drafts and sites awaiting approval are not public.
export const getPublicSite = createServerFn({ method: "GET" })
  .validator(z.object({ slug: z.string().min(1).max(80) }))
  .handler(async ({ data }) => {
    const site = await getPublishedSite(data.slug);
    if (!site) return null;
    const [reviews, settings] = await Promise.all([listSiteReviews(site.id, { includeHidden: false }), getAllSettings()]);
    return { site, reviews: reviews.map(({ hidden: _h, sortOrder: _s, ...r }) => r), cookiePolicyVersion: settings["cookies.policyVersion"] };
  });

export const sendContactMessage = createServerFn({ method: "POST" })
  .validator(
    z.object({
      siteId: z.string().min(4).max(64),
      name: z.string().trim().min(1, "Skriv dit navn.").max(120),
      contact: z.string().trim().min(5, "Skriv din telefon eller e-mail, så vi kan svare.").max(200),
      message: z.string().trim().min(2, "Skriv en besked.").max(5000),
      website: z.string().max(200),
      elapsedMs: z.number().int().min(0),
    }),
  )
  .handler(async ({ data }) => submitContact(data, requestInfo().ip));
