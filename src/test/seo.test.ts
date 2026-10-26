// @vitest-environment node
import { describe, expect, it } from "vitest";
import { buildSite, type Site, type WizardData } from "@/lib/site";
import { NEUTRAL_PERSONA } from "@/lib/design/persona";
import { keywordSuggestions, seoReport, siteImages, suggestMeta } from "@/lib/seo";

const data: WizardData = {
  business: { name: "Salon Lyng", industry: "skoenhed", description: "Dameklip, herreklip og farve i hjertet af Horsens.", location: "Horsens", phone: "12345678", email: "", address: "Storegade 10, 8700 Horsens" },
  goals: [],
  persona: NEUTRAL_PERSONA,
  mode: "any",
  primary: "",
  audience: "",
  pages: ["Forside", "Ydelser", "Kontakt"],
};
const check = (site: Site, id: string, ctx = {}) => seoReport(site, ctx).checks.find((c) => c.id === id);

describe("the SEO check", () => {
  it("asks for a keyword first, and then checks it in title, description and top", () => {
    const site = buildSite(data);
    expect(check(site, "keyword")?.status).toBe("bad");
    expect(check(site, "keyword-title")).toBeUndefined();
    const withKw = { ...site, seo: { ...site.seo, keyword: "frisør Horsens", title: "Frisør i Horsens | Salon Lyng", description: "Din frisøren i Horsens." } };
    expect(check(withKw, "keyword-title")?.status).toBe("good");
    // Danish endings count: "frisøren" has "frisør" in it.
    expect(check(withKw, "keyword-description")?.status).toBe("good");
    const other = { ...withKw, seo: { ...withKw.seo, title: "Salon Lyng" } };
    expect(check(other, "keyword-title")?.status).toBe("bad");
  });

  it("scores higher as the advice is followed", () => {
    const site = buildSite(data);
    const before = seoReport(site, { reviews: 0 }).score;
    const better: Site = {
      ...site,
      seo: { ...site.seo, keyword: "frisør Horsens", ...suggestMeta(site, "frisør Horsens") },
      imageAlts: Object.fromEntries(siteImages(site).map((u) => [u, "Frisør klipper i salonen"])),
    };
    const after = seoReport(better, { reviews: 12, published: true }).score;
    expect(after).toBeGreaterThan(before);
    expect(after).toBeLessThanOrEqual(100);
    expect(before).toBeGreaterThanOrEqual(0);
  });

  it("warns about too many repeats of the keyword", () => {
    const site = buildSite(data);
    const stuffed = { ...site, seo: { ...site.seo, keyword: "frisør" }, sections: site.sections.map((s) => (s.type === "about" || s.type === "hero" ? { ...s, body: "frisør ".repeat(80) } : s)) };
    expect(check(stuffed, "keyword-density")?.status).toBe("bad");
  });

  it("suggests keywords from the trade and the town, and a title that fits Google", () => {
    const site = buildSite(data);
    const ideas = keywordSuggestions(site);
    expect(ideas[0]).toMatch(/horsens$/i);
    const meta = suggestMeta(site, "frisør Horsens");
    expect(meta.title).toMatch(/^Frisør Horsens \| Salon Lyng/);
    expect(meta.title.length).toBeLessThanOrEqual(60);
    expect(meta.description.length).toBeLessThanOrEqual(155);
  });

  it("lists what NemWeb handles as passed", () => {
    const r = seoReport(buildSite(data));
    expect(r.checks.filter((c) => c.category === "teknisk" && c.id !== "published").every((c) => c.status === "good")).toBe(true);
  });
});
