// @vitest-environment node
import { describe, expect, it } from "vitest";
import { DEFAULT_HOME, homeContentSchema, withHomeDefaults } from "@/lib/home-content";
import { getAllSettings, SETTING_SCHEMAS } from "@/server/settings";

describe("front page content", () => {
  it("defaults are valid and are what the page shows before admin saves anything", async () => {
    expect(homeContentSchema.safeParse(DEFAULT_HOME).success).toBe(true);
    expect(SETTING_SCHEMAS["content.home"].safeParse(DEFAULT_HOME).success).toBe(true);
    expect((await getAllSettings())["content.home"]).toEqual(DEFAULT_HOME);
  });

  it("fills an older saved version with what has been added since", () => {
    const old = { ...DEFAULT_HOME, order: ["faq", "examples"] as never, hero: { title: "Egen titel" } as never };
    const merged = withHomeDefaults(old);
    expect(merged.hero.title).toBe("Egen titel");
    expect(merged.hero.bullets).toEqual(DEFAULT_HOME.hero.bullets);
    expect(merged.order.slice(0, 2)).toEqual(["faq", "examples"]);
    expect(merged.order).toHaveLength(DEFAULT_HOME.order.length);
  });

  it("refuses content that would break the page", () => {
    expect(homeContentSchema.safeParse({ ...DEFAULT_HOME, order: ["nope"] }).success).toBe(false);
    expect(homeContentSchema.safeParse({ ...DEFAULT_HOME, facts: { ...DEFAULT_HOME.facts, items: [{ icon: "unknown", title: "", text: "" }] } }).success).toBe(false);
  });
});
