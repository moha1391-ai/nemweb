// Illustrative, configurable plans (DKK ex. VAT). Edit here to change pricing everywhere.
export interface Plan {
  id: string;
  name: string;
  monthly: number;
  yearlyPerMonth: number;
  sites: number;
  features: string[];
  highlight?: boolean;
}

export const PLANS: Plan[] = [
  // Only list what the product actually does today.
  { id: "start", name: "Start", monthly: 149, yearlyPerMonth: 119, sites: 1, features: ["1 hjemmeside", "Hosting & SSL", "NemWeb-adresse", "Kontaktformular med besked på mail", "Egne billeder og anmeldelser"] },
  { id: "pro", name: "Pro", monthly: 249, yearlyPerMonth: 199, sites: 1, highlight: true, features: ["Alt i Start", "Eget domæne", "SEO-værktøjer", "Booking-knap til jeres bookingsystem", "Google-anmeldelser"] },
  { id: "business", name: "Business", monthly: 449, yearlyPerMonth: 359, sites: 3, features: ["Alt i Pro", "Op til 3 hjemmesider", "Prioriteret support"] },
];
