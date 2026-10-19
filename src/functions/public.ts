// Public configuration read by the marketing pages and the wizard. Contains no secrets.
import { createServerFn } from "@tanstack/react-start";
import { getAllSettings } from "@/server/settings";

export const getPublicConfig = createServerFn({ method: "GET" }).handler(async () => {
  const s = await getAllSettings();
  return {
    plans: s["pricing.plans"],
    templateOverrides: s["templates.overrides"],
    features: { signup: s["features.signup"], reviews: s["features.reviews"] },
  };
});
