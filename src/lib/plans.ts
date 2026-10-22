import type { ModuleId } from "./modules";

// Illustrative, configurable plans (DKK ex. VAT). Edit here to change pricing everywhere.
export interface Plan {
  id: string;
  name: string;
  monthly: number;
  yearlyPerMonth: number;
  // Published (or sent for publishing) sites, and drafts being worked on.
  liveSites: number;
  drafts: number;
  features: string[];
  highlight?: boolean;
  // Editor modules included (see src/lib/modules.ts); missing on plans saved before them.
  modules?: ModuleId[] | undefined;
}

// Without a plan: one draft, and it can be sent for publishing (we then agree on a plan).
export const NO_PLAN = { liveSites: 1, drafts: 1 };

export const PLANS: Plan[] = [
  // Only list what the product actually does today.
  { id: "pro", name: "Pro", monthly: 249, yearlyPerMonth: 199, liveSites: 1, drafts: 3, highlight: true, modules: ["henvendelser", "booking", "google"], features: ["1 udgivet hjemmeside", "Op til 3 kladder", "Tekster skrevet til jer", "Hosting & SSL", "Eget domæne", "Kontaktformular med besked på mail", "Online booking med bekræftelse på mail", "Google-anmeldelser"] },
  { id: "business", name: "Business", monthly: 449, yearlyPerMonth: 359, liveSites: 3, drafts: 5, modules: ["henvendelser", "booking", "google", "kunder", "funktioner"], features: ["Alt i Pro", "Op til 3 udgivne hjemmesider", "Op til 5 kladder", "Prioriteret support"] },
];
