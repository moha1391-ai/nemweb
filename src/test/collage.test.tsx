// @vitest-environment node
import { describe, expect, it } from "vitest";
import { renderToString } from "react-dom/server";
import { SiteRenderer } from "@/components/site-renderer";
import { presetById, presetDesign } from "@/lib/design/presets";
import { buildSite, type WizardData } from "@/lib/site";
import { NEUTRAL_PERSONA } from "@/lib/design/persona";

const data = (images: string[]): WizardData => ({
  business: { name: "Salon Lyng", industry: "skoenhed", description: "", location: "Horsens", phone: "1", email: "" },
  goals: [],
  persona: NEUTRAL_PERSONA,
  mode: "any",
  primary: "",
  audience: "",
  pages: ["Forside", "Galleri"],
  images,
});
const heroSources = (images: string[]) => {
  const d = data(images);
  const site = buildSite(d, presetDesign(presetById("lumo")!, { industry: "skoenhed" }, "x").design, {});
  const html = renderToString(<SiteRenderer site={site} />);
  const hero = html.slice(0, html.indexOf('id="s-services"') > 0 ? html.indexOf('id="s-services"') : undefined);
  return [...hero.matchAll(/<img[^>]*src="([^"]+)"/g)].map((m) => m[1]!).filter((src) => !src.startsWith("data:") && !src.includes("/media/logo"));
};

describe("collage hero", () => {
  it("shows three different photos", () => {
    const urls = ["a", "b", "c", "d"].map((x) => `https://images.unsplash.com/photo-${x}?w=1600`);
    const srcs = heroSources(urls);
    expect(srcs.length).toBe(3);
    expect(new Set(srcs).size).toBe(3);
  });

  it("never repeats the one photo it has", () => {
    expect(heroSources(["https://images.unsplash.com/photo-a?w=1600"])).toHaveLength(1);
  });
});
