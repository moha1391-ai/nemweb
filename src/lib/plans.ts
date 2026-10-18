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
  { id: "start", name: "Start", monthly: 149, yearlyPerMonth: 119, sites: 1, features: ["1 hjemmeside", "Hosting & SSL", "Websmed-subdomæne", "Kontaktformular", "Op til 5 sider"] },
  { id: "pro", name: "Pro", monthly: 249, yearlyPerMonth: 199, sites: 1, highlight: true, features: ["Alt i Start", "Eget domæne", "Ubegrænsede sider", "SEO-værktøjer", "AI-assistent til ændringer"] },
  { id: "business", name: "Business", monthly: 449, yearlyPerMonth: 359, sites: 3, features: ["Alt i Pro", "Op til 3 hjemmesider", "Prioriteret support", "Besøgsstatistik", "Booking-integration"] },
];
