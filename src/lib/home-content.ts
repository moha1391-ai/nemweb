// The NemWeb front page as data, so admin can change texts, order and which sections show.
// The defaults are the page as written; admin's version is stored in the content.home setting.
import { z } from "zod";

export const HOME_SECTIONS = ["examples", "facts", "pricing", "compare", "faq", "cta"] as const;
export type HomeSectionId = (typeof HOME_SECTIONS)[number];

export const HOME_SECTION_LABELS: Record<HomeSectionId | "hero" | "seo", string> = {
  hero: "Topsektion",
  examples: "Eksempler",
  facts: "Fakta",
  pricing: "Priser",
  compare: "Sammenligning",
  faq: "Spørgsmål",
  cta: "Afslutning",
  seo: "Google",
};

// Icons the facts can use (see src/components/home-page.tsx).
export const FACT_ICONS = ["palette", "layers", "dices", "image", "shield", "phone", "zap", "clock", "heart", "star", "search", "sparkles"] as const;

const text = (max = 200) => z.string().max(max);
// A heading in two lines: the second in the brand colour.
const heading = z.object({ title: text(120), highlight: text(120) });

export const homeContentSchema = z.object({
  order: z.array(z.enum(HOME_SECTIONS)).max(HOME_SECTIONS.length),
  hidden: z.array(z.enum(HOME_SECTIONS)).max(HOME_SECTIONS.length),
  seo: z.object({ title: text(70), description: text(170) }),
  hero: heading.extend({
    bullets: z.array(text(100)).max(5),
    formTag: text(60),
    formTitle: text(60),
    formHighlight: text(60),
    formLabel: text(80),
    formButton: text(30),
    formSteps: z.array(text(60)).max(2),
    showPrice: z.boolean(),
  }),
  examples: heading.extend({ tag: text(40), text: text(300) }),
  facts: z.object({ tag: text(40), title: text(120), items: z.array(z.object({ icon: z.enum(FACT_ICONS), title: text(60), text: text(240) })).max(9) }),
  pricing: heading.extend({ tag: text(40) }),
  compare: z.object({
    title: text(120),
    ours: z.object({ title: text(40), rows: z.array(z.tuple([text(40), text(60)])).max(8) }),
    theirs: z.object({ title: text(40), rows: z.array(z.tuple([text(40), text(60)])).max(8) }),
    note: text(200),
  }),
  faq: heading.extend({ tag: text(40), text: text(300), items: z.array(z.object({ q: text(150), a: text(800) })).max(12) }),
  cta: heading.extend({ text: text(200), button: text(30) }),
});
export type HomeContent = z.infer<typeof homeContentSchema>;

export const DEFAULT_HOME: HomeContent = {
  order: [...HOME_SECTIONS],
  hidden: [],
  seo: {
    title: "NemWeb – en hjemmeside, der ligner jer",
    description: "NemWeb designer en hjemmeside til din virksomhed ud fra jeres personlighed. Én gennemarbejdet side med tekster skrevet til jer. Hosting, SEO og ændringer inkluderet.",
  },
  hero: {
    title: "Din egen hjemmeside",
    highlight: "designet på få minutter",
    bullets: ["Unikt design, der ikke ligner konkurrentens", "Hosting, SSL og SEO er inkluderet", "Ingen opstartspris. Ingen binding."],
    formTag: "Hjemmesider til alle brancher",
    formTitle: "Lad os designe",
    formHighlight: "jeres hjemmeside",
    formLabel: "Hvad hedder virksomheden?",
    formButton: "Prøv gratis",
    formSteps: ["Svar på få spørgsmål (2 min.)", "Se din side, før du beslutter dig"],
    showPrice: true,
  },
  examples: { tag: "Eksempler", title: "Seks elektrikere.", highlight: "Seks forskellige hjemmesider.", text: "Samme branche, forskellig personlighed. Alle seks sider er designet af NemWeb, så ingen af dem ligner de andre." },
  facts: {
    tag: "Derfor NemWeb",
    title: "Fakta om jeres nye hjemmeside",
    items: [
      { icon: "palette", title: "Unikt design", text: "Layout, skrift og farver sammensættes ud fra jeres personlighed. Ingen fast skabelon." },
      { icon: "layers", title: "Tekster skrevet til jer", text: "Teksterne skrives ud fra jeres svar, så siden lyder som jer. Ingen standardfraser." },
      { icon: "dices", title: "Ret én ting ad gangen", text: "Ny topsektion, skrift eller farver med ét klik. Resten bliver, hvor det er." },
      { icon: "image", title: "Billeder fra start", text: "Gratis fotos fra vores fotobank eller jeres egne billeder. Ikoner til jeres ydelser følger med." },
      { icon: "shield", title: "Ærligt indhold", text: "Vi opdigter aldrig anmeldelser, priser eller tal. Det, der mangler, beder vi jer om." },
      { icon: "phone", title: "Mobilvenlig", text: "Siden ser skarp ud på telefon, tablet og computer." },
    ],
  },
  pricing: { tag: "Priser", title: "Enkle priser.", highlight: "Alt er med." },
  compare: {
    title: "NemWeb sammenlignet med et traditionelt webbureau",
    ours: { title: "NemWeb", rows: [["Opbygning", "Designmotor + dig"], ["Første udkast", "Få minutter"], ["Ændringer", "Selv, når som helst"], ["Hosting & SSL", "Inkluderet"], ["Opstartspris", "0,-"]] },
    theirs: { title: "Traditionelt webbureau", rows: [["Opbygning", "Manuelt arbejde"], ["Første udkast", "2–6 uger"], ["Ændringer", "Timepris"], ["Hosting & SSL", "Ofte tilkøb"], ["Opstartspris", "15.000–40.000,-"]] },
    note: "Bureaupriser er typiske markedspriser for en lille virksomhedsside.",
  },
  faq: {
    tag: "Spørgsmål",
    title: "Har du spørgsmål?",
    highlight: "Vi har svarene.",
    text: "Kan du ikke finde svaret? Skriv til hej@nemweb.dk.",
    items: [
      { q: "Skal jeg kunne kode?", a: "Nej. Du svarer på nogle få spørgsmål om din virksomhed, og så laver vi en færdig hjemmeside med tekster skrevet til jer. Alt kan redigeres med klik." },
      { q: "Kommer min side til at ligne konkurrentens?", a: "Nej. Designet sammensættes ud fra jeres personlighed og sammenlignes med de sider, vi allerede har lavet i jeres branche, så det skiller sig ud." },
      { q: "Hvad koster det?", a: "Der er ingen oprettelsesgebyr. Du betaler et fast månedligt beløb, som dækker hosting, SSL og løbende ændringer." },
      { q: "Kan jeg bruge mit eget domæne?", a: "Ja. På Pro og Business kan du forbinde dit eget domæne eller bruge et gratis NemWeb-subdomæne." },
      { q: "Hvem ejer indholdet?", a: "Det gør du. Tekster og billeder er dine, og du kan altid eksportere dem." },
      { q: "Kan jeg opsige?", a: "Ja, månedlige abonnementer kan opsiges til udgangen af måneden." },
    ],
  },
  cta: { title: "Klar til at komme i gang?", highlight: "Det tager kun få minutter.", text: "Gratis at prøve. Intet kreditkort. Ingen binding.", button: "Lav min hjemmeside" },
};

// A saved version, filled up with defaults for anything added since it was saved.
export function withHomeDefaults(saved: Partial<HomeContent> | null | undefined): HomeContent {
  if (!saved) return DEFAULT_HOME;
  const merged = { ...DEFAULT_HOME, ...saved } as HomeContent;
  for (const k of ["seo", "hero", "examples", "facts", "pricing", "compare", "faq", "cta"] as const) merged[k] = { ...DEFAULT_HOME[k], ...(saved[k] ?? {}) } as never;
  // Sections added later appear at the end.
  merged.order = [...merged.order.filter((s) => HOME_SECTIONS.includes(s)), ...HOME_SECTIONS.filter((s) => !merged.order.includes(s))];
  return merged;
}

// Messages between Admin → Forside and the front page shown in its preview frame.
export const PREVIEW_READY = "nemweb-home-ready";
export const PREVIEW_DRAFT = "nemweb-home-draft";
export const PREVIEW_SCROLL = "nemweb-home-scroll";
