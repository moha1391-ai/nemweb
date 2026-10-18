import elImg from "@/assets/t-el.jpg";
import cleanImg from "@/assets/t-clean.jpg";
import restImg from "@/assets/t-rest.jpg";
import beautyImg from "@/assets/t-beauty.jpg";
import consultImg from "@/assets/t-consult.jpg";
import buildImg from "@/assets/t-build.jpg";

/* ---------- Structured website data model ---------- */

export type SectionType =
  | "hero"
  | "services"
  | "about"
  | "gallery"
  | "testimonials"
  | "pricing"
  | "cta"
  | "contact";

export interface SectionItem {
  title: string;
  text: string;
}

export interface Section {
  id: string;
  type: SectionType;
  heading: string;
  body: string;
  image?: string | undefined;
  ctaLabel?: string | undefined;
  items?: SectionItem[] | undefined;
}

export interface Theme {
  primary: string;
  background: string;
  foreground: string;
  surface: string;
  font: "grotesk" | "serif" | "rounded";
  heroLayout: "split" | "full" | "centered";
  radius: number;
}

export interface PageEntry {
  id: string;
  title: string;
  enabled: boolean;
}

export interface Business {
  name: string;
  industry: IndustryId;
  description: string;
  location: string;
  phone: string;
  email: string;
  website?: string | undefined;
}

export interface Site {
  id: string;
  templateId: IndustryId;
  business: Business;
  goals: string[];
  audience: string;
  theme: Theme;
  pages: PageEntry[];
  sections: Section[];
  seo: { title: string; description: string; slug: string };
  status: "draft" | "published-pending";
  createdAt: number;
  updatedAt: number;
}

/* ---------- Industries & templates ---------- */

export type IndustryId =
  | "elektriker"
  | "rengoering"
  | "restaurant"
  | "skoenhed"
  | "konsulent"
  | "byggeri"
  | "vvs"
  | "fitness"
  | "andet";

export const INDUSTRIES: { id: IndustryId; label: string }[] = [
  { id: "elektriker", label: "Elektriker" },
  { id: "vvs", label: "VVS / blikkenslager" },
  { id: "restaurant", label: "Restaurant / café" },
  { id: "rengoering", label: "Rengøringsfirma" },
  { id: "skoenhed", label: "Frisør / skønhedssalon" },
  { id: "fitness", label: "Fitness / træning" },
  { id: "konsulent", label: "Konsulent / rådgiver" },
  { id: "byggeri", label: "Håndværker / byggefirma" },
  { id: "andet", label: "Anden virksomhed" },
];

export interface Template {
  id: IndustryId;
  name: string;
  industry: string;
  style: string;
  image: string;
  theme: Theme;
  services: SectionItem[];
  tagline: string;
}

export const TEMPLATES: Template[] = [
  {
    id: "elektriker",
    name: "Volt",
    industry: "Elektriker",
    style: "Skarp & tillidsvækkende",
    image: elImg,
    tagline: "Autoriseret el-arbejde – udført rigtigt første gang",
    theme: { primary: "#1f4fd1", background: "#ffffff", foreground: "#0f172a", surface: "#f1f5fb", font: "grotesk", heroLayout: "split", radius: 6 },
    services: [
      { title: "El-installationer", text: "Nye installationer i hus, lejlighed og erhverv." },
      { title: "Fejlfinding & døgnvagt", text: "Hurtig hjælp når strømmen svigter – også om natten." },
      { title: "Elbil-ladere", text: "Installation af ladestandere med fuld dokumentation." },
    ],
  },
  {
    id: "rengoering",
    name: "Frisk",
    industry: "Rengøring",
    style: "Lyst & venligt",
    image: cleanImg,
    tagline: "Et rent hjem uden besvær",
    theme: { primary: "#2f8f6b", background: "#fbfdfb", foreground: "#173127", surface: "#eaf5ef", font: "rounded", heroLayout: "centered", radius: 20 },
    services: [
      { title: "Privat rengøring", text: "Fast ugentlig eller hver 14. dag." },
      { title: "Erhvervsrengøring", text: "Kontorer, klinikker og butikker." },
      { title: "Flytterengøring", text: "Godkendt af udlejer – ellers kommer vi igen." },
    ],
  },
  {
    id: "restaurant",
    name: "Bord",
    industry: "Restaurant",
    style: "Mørkt & stemningsfuldt",
    image: restImg,
    tagline: "Årstidens råvarer, serveret med omhu",
    theme: { primary: "#c8a25a", background: "#15120f", foreground: "#f3ebdd", surface: "#221d18", font: "serif", heroLayout: "full", radius: 2 },
    services: [
      { title: "Frokost", text: "Smørrebrød og små retter tirsdag–lørdag." },
      { title: "Aftenmenu", text: "Fire eller seks retter med vinmenu." },
      { title: "Selskaber", text: "Lukkede arrangementer op til 40 gæster." },
    ],
  },
  {
    id: "skoenhed",
    name: "Blush",
    industry: "Skønhedssalon",
    style: "Blødt & elegant",
    image: beautyImg,
    tagline: "Tid til dig selv",
    theme: { primary: "#b5615a", background: "#fdf7f4", foreground: "#3b2522", surface: "#f6e7e1", font: "serif", heroLayout: "split", radius: 28 },
    services: [
      { title: "Klip & farve", text: "Personlig rådgivning og skånsomme produkter." },
      { title: "Bryn & vipper", text: "Farvning, laminering og forming." },
      { title: "Ansigtsbehandling", text: "Rens, peeling og massage." },
    ],
  },
  {
    id: "konsulent",
    name: "Klarhed",
    industry: "Konsulent",
    style: "Minimalistisk & professionelt",
    image: consultImg,
    tagline: "Strategisk rådgivning for små og mellemstore virksomheder",
    theme: { primary: "#111111", background: "#f7f6f2", foreground: "#111111", surface: "#ecebe5", font: "grotesk", heroLayout: "centered", radius: 0 },
    services: [
      { title: "Strategi", text: "Klare prioriteter og en plan, der kan eksekveres." },
      { title: "Økonomi & drift", text: "Overblik over tal, processer og nøgletal." },
      { title: "Ledelsessparring", text: "Fortrolig sparring for ejere og ledere." },
    ],
  },
  {
    id: "byggeri",
    name: "Tømrer",
    industry: "Byggefirma",
    style: "Robust & jordnært",
    image: buildImg,
    tagline: "Byggeri med håndværk og overholdte deadlines",
    theme: { primary: "#d4651c", background: "#faf8f4", foreground: "#22201c", surface: "#efe9df", font: "grotesk", heroLayout: "full", radius: 4 },
    services: [
      { title: "Nybyg", text: "Træhuse og tilbygninger fra fundament til tag." },
      { title: "Renovering", text: "Køkken, bad, vinduer og tag." },
      { title: "Totalentreprise", text: "Én kontakt – vi koordinerer alle fag." },
    ],
  },
];

export const templateFor = (industry: IndustryId): Template => {
  const map: Partial<Record<IndustryId, IndustryId>> = { vvs: "elektriker", fitness: "skoenhed", andet: "konsulent" };
  return TEMPLATES.find((t) => t.id === (map[industry] ?? industry)) ?? TEMPLATES[4]!;
};

export const GOALS = [
  "Få flere henvendelser",
  "Modtage tilbudsforespørgsler",
  "Online booking",
  "Vise ydelser",
  "Vise portfolio",
  "Sælge produkter",
  "Give praktisk information",
];

export const PAGE_OPTIONS = ["Forside", "Om os", "Ydelser", "Galleri", "Udtalelser", "Priser", "Kontakt", "Blog"];

export function recommendPages(industry: IndustryId, goals: string[]): string[] {
  const p = new Set(["Forside", "Om os", "Ydelser", "Kontakt"]);
  if (goals.includes("Vise portfolio") || ["byggeri", "skoenhed", "restaurant"].includes(industry)) p.add("Galleri");
  if (goals.includes("Få flere henvendelser") || goals.includes("Modtage tilbudsforespørgsler")) p.add("Udtalelser");
  if (goals.includes("Online booking") || goals.includes("Sælge produkter") || industry === "rengoering") p.add("Priser");
  return PAGE_OPTIONS.filter((x) => p.has(x));
}

/* ---------- Generation (template-based, deterministic) ---------- */

export const uid = () => Math.random().toString(36).slice(2, 10);

export const slugify = (s: string) =>
  s.toLowerCase().replace(/æ/g, "ae").replace(/ø/g, "oe").replace(/å/g, "aa").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") || "min-side";

export interface WizardData {
  business: Business;
  goals: string[];
  style: Theme["font"] | "auto";
  primary: string;
  audience: string;
  pages: string[];
}

export function generateSections(d: WizardData): Section[] {
  const t = templateFor(d.business.industry);
  const b = d.business;
  const loc = b.location || "dit område";
  const wantsQuote = d.goals.includes("Modtage tilbudsforespørgsler");
  const wantsBooking = d.goals.includes("Online booking");
  const cta = wantsBooking ? "Book tid" : wantsQuote ? "Få et uforpligtende tilbud" : "Kontakt os";
  const s: Section[] = [
    {
      id: uid(),
      type: "hero",
      heading: `${b.name} – ${t.tagline.toLowerCase()}`,
      body: b.description || `Vi hjælper ${d.audience || "kunder"} i ${loc} med kvalitet, ærlige priser og personlig service.`,
      image: t.image,
      ctaLabel: cta,
    },
    {
      id: uid(),
      type: "services",
      heading: "Det hjælper vi med",
      body: `Udvalgte ydelser fra ${b.name}.`,
      items: t.services.map((x) => ({ ...x })),
    },
    {
      id: uid(),
      type: "about",
      heading: `Om ${b.name}`,
      body: `${b.name} er en lokal virksomhed med base i ${loc}. Vi går op i ordentligt arbejde, klar kommunikation og at overholde aftaler. ${d.audience ? `Vores kunder er typisk ${d.audience.toLowerCase()}.` : ""}`.trim(),
      image: t.image,
    },
  ];
  if (d.pages.includes("Galleri")) s.push({ id: uid(), type: "gallery", heading: "Udvalgte projekter", body: "Et lille udsnit af vores arbejde.", image: t.image });
  if (d.pages.includes("Udtalelser"))
    s.push({
      id: uid(),
      type: "testimonials",
      heading: "Det siger vores kunder",
      body: "",
      items: [
        { title: "Mette, " + (b.location || "kunde"), text: "Professionelt, hurtigt og til den aftalte pris. Kan varmt anbefales." },
        { title: "Lars K.", text: "Rigtig god kommunikation hele vejen igennem." },
      ],
    });
  if (d.pages.includes("Priser"))
    s.push({
      id: uid(),
      type: "pricing",
      heading: "Priser",
      body: "Vejledende priser inkl. moms.",
      items: [
        { title: "Basis", text: "Fra 495 kr." },
        { title: "Standard", text: "Fra 995 kr." },
        { title: "Udvidet", text: "Efter aftale" },
      ],
    });
  s.push({ id: uid(), type: "cta", heading: wantsBooking ? "Klar til at booke?" : "Skal vi tage en snak?", body: `Ring på ${b.phone || "telefon"} eller skriv til os – vi svarer inden for én hverdag.`, ctaLabel: cta });
  if (d.pages.includes("Kontakt")) s.push({ id: uid(), type: "contact", heading: "Kontakt", body: `${b.name} · ${loc}` });
  return s;
}

export function buildSite(d: WizardData): Site {
  const t = templateFor(d.business.industry);
  const theme: Theme = { ...t.theme, ...(d.style !== "auto" ? { font: d.style } : {}), ...(d.primary ? { primary: d.primary } : {}) };
  const now = Date.now();
  return {
    id: uid(),
    templateId: t.id,
    business: d.business,
    goals: d.goals,
    audience: d.audience,
    theme,
    pages: d.pages.map((title) => ({ id: uid(), title, enabled: true })),
    sections: generateSections(d),
    seo: {
      title: `${d.business.name} | ${INDUSTRIES.find((i) => i.id === d.business.industry)?.label ?? ""} i ${d.business.location || "Danmark"}`,
      description: (d.business.description || t.tagline).slice(0, 155),
      slug: slugify(d.business.name),
    },
    status: "draft",
    createdAt: now,
    updatedAt: now,
  };
}

/* ---------- Local persistence (prototype; swap for Cloud later) ---------- */

const KEY = "websmed.sites.v1";
export const WIZARD_KEY = "websmed.wizard.v1";

export function loadSites(): Site[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(KEY) || "[]");
  } catch {
    return [];
  }
}
export function loadSite(id: string) {
  return loadSites().find((s) => s.id === id);
}
export function saveSite(site: Site) {
  const all = loadSites().filter((s) => s.id !== site.id);
  localStorage.setItem(KEY, JSON.stringify([site, ...all]));
}
export function deleteSite(id: string) {
  localStorage.setItem(KEY, JSON.stringify(loadSites().filter((s) => s.id !== id)));
}

/* ---------- Demo assistant: supported natural-language edits ---------- */

export function applyInstruction(site: Site, text: string): { site: Site; applied: string[] } {
  const q = text.toLowerCase();
  const applied: string[] = [];
  let next: Site = structuredClone(site);
  if (/mørk|dark/.test(q)) {
    next.theme = { ...next.theme, background: "#121417", foreground: "#eef0f2", surface: "#1d2126" };
    applied.push("Skiftede til et mørkt farvetema");
  }
  if (/lys|light/.test(q)) {
    next.theme = { ...next.theme, background: "#ffffff", foreground: "#14171a", surface: "#f2f4f6" };
    applied.push("Skiftede til et lyst farvetema");
  }
  if (/moderne|modern/.test(q)) {
    next.theme = { ...next.theme, font: "grotesk", radius: 14, heroLayout: "split" };
    applied.push("Gjorde designet mere moderne (skrift, hjørner, layout)");
  }
  if (/klassisk|elegant/.test(q)) {
    next.theme = { ...next.theme, font: "serif" };
    applied.push("Skiftede til en elegant serif-skrift");
  }
  const colors: Record<string, string> = { blå: "#1f4fd1", grøn: "#2f8f6b", rød: "#c2372f", orange: "#d4651c", sort: "#111111", lilla: "#6d3fc4", guld: "#c8a25a" };
  for (const [k, v] of Object.entries(colors))
    if (q.includes(k)) {
      next.theme.primary = v;
      applied.push(`Ændrede hovedfarven til ${k}`);
      break;
    }
  const emph = q.match(/fremhæv(?:e)?\s+(?:vores\s+)?(.+?)(?:[.,]|$)/);
  if (emph) {
    const topic = (emph[1] ?? "").trim();
    const hero = next.sections.find((s) => s.type === "hero");
    if (hero) hero.body = `${topic.charAt(0).toUpperCase() + topic.slice(1)} – vi står klar, når du har brug for os. ${hero.body}`;
    const svc = next.sections.find((s) => s.type === "services");
    if (svc?.items) svc.items = [{ title: topic.charAt(0).toUpperCase() + topic.slice(1), text: "Vores vigtigste ydelse – kontakt os i dag." }, ...svc.items];
    applied.push(`Fremhævede "${topic}" i toppen og under ydelser`);
  }
  if (/kortere|kort/.test(q)) {
    next.sections = next.sections.map((s) => ({ ...s, body: (s.body.split(". ")[0] ?? "").replace(/\.?$/, ".") }));
    applied.push("Forkortede teksterne");
  }
  if (!applied.length) next = site;
  return { site: next, applied };
}
