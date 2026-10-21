// Website copy written by Claude from what the customer told us in the wizard.
// The key stays on the server; without ANTHROPIC_API_KEY the wizard uses the standard copy.
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import * as z from "zod/v4";
import { env } from "./env";

export const aiEnabled = () => !!env("ANTHROPIC_API_KEY")?.trim();
export const AI_MODEL = "claude-opus-5-5";

const item = z.object({ title: z.string(), text: z.string() });
// A service with the texts for its own page.
const service = z.object({ title: z.string(), text: z.string(), intro: z.string(), points: z.array(z.string()), details: z.string(), faq: z.array(item) });
export const SiteTextsSchema = z.object({
  hero: z.object({ heading: z.string(), body: z.string() }),
  // Same titles and order as the services we were given; only the descriptions are written.
  services: z.array(service),
  servicesIntro: z.string(),
  why: z.object({ heading: z.string(), items: z.array(item) }),
  about: z.object({ heading: z.string(), body: z.string() }),
  help: z.object({ heading: z.string(), body: z.string(), items: z.array(item) }),
  faq: z.array(item),
  cta: z.object({ heading: z.string(), body: z.string() }),
  seo: z.object({ title: z.string(), description: z.string() }),
});
export type SiteTexts = z.infer<typeof SiteTextsSchema>;

export interface CopyBrief {
  name: string;
  trade: string;
  location: string;
  description: string;
  difference: string;
  audience: string;
  services: { title: string; text: string }[];
  visit: "address" | "comes-out";
  address: string;
  hours: string;
  cta: "contact" | "booking" | "quote";
  ownerFirstName: string;
}

// Fixed, so it caches across requests. The brief goes in the user message.
const SYSTEM = `Du skriver tekster til hjemmesider for små danske virksomheder. Teksterne skal lyde som virksomheden selv: varme, konkrete og troværdige, skrevet til kunden i du-form, på naturligt dansk uden reklamesprog og uden udråbstegn.

Brug kun det, virksomheden har fortalt i briefen, og det, der almindeligvis gælder for faget. Det er afgørende, fordi teksterne offentliggøres i virksomhedens navn (markedsføringsloven):
- Find ikke på tal, priser, årstal, antal kunder, år i branchen, certificeringer, autorisationer, priser/awards, garantier, svartider eller anmeldelser. Står det ikke i briefen, så skriv det ikke.
- Nævn kun ydelser, der står i briefen.
- Brug byen/området fra briefen, så siden kan findes lokalt, men gentag det ikke i hver sætning.

Længder: overskrifter 3–8 ord. Topsektionens tekst 1–2 sætninger. Ydelsesbeskrivelser 1–2 sætninger hver. Hver ydelse har også sin egen underside: en indledning på 1–2 sætninger, 3–4 korte punkter om, hvad kunden får (2–5 ord hver), en uddybende tekst på 4–6 sætninger om, hvordan det foregår, og 2–3 spørgsmål og svar om netop den ydelse. "Derfor os": præcis 3 punkter med en titel på 2–4 ord og én sætning. "Om os": 3–5 sætninger. "Brug for hjælp": en overskrift formet som et spørgsmål, én sætning og præcis 3 typiske situationer (titel og én sætning). Spørgsmål og svar: 4–5 spørgsmål, som kunder i faget typisk stiller, med korte svar; svar på pris med at det afhænger af opgaven, og at man kan få et tilbud. Afslutning: en kort overskrift og én sætning, der opfordrer til at tage kontakt. SEO-titel højst 60 tegn med fag og by; SEO-beskrivelse højst 155 tegn.`;

function briefText(b: CopyBrief): string {
  const lines = [
    `Virksomhed: ${b.name}`,
    `Fag: ${b.trade}`,
    `By/område: ${b.location}`,
    b.description && `Beskrivelse med deres egne ord: ${b.description}`,
    b.difference && `Det gør dem anderledes: ${b.difference}`,
    b.audience && `Typiske kunder: ${b.audience}`,
    b.visit === "address" ? `Kunderne kommer til dem${b.address ? ` på ${b.address}` : ""}.${b.hours ? ` Åbningstider: ${b.hours}.` : ""}` : "De kommer ud til kunderne.",
    `Det vigtigste, besøgende skal gøre: ${b.cta === "booking" ? "booke en tid" : b.cta === "quote" ? "bede om et tilbud" : "kontakte dem"}`,
    b.ownerFirstName && `Indehaverens fornavn: ${b.ownerFirstName}`,
    "Ydelser (behold titler og rækkefølge, skriv kun beskrivelserne):",
    ...b.services.map((s) => `- ${s.title}${s.text ? `: ${s.text}` : ""}`),
  ];
  return lines.filter(Boolean).join("\n");
}

let client: Anthropic | null = null;
const anthropic = () => (client ??= new Anthropic({ apiKey: env("ANTHROPIC_API_KEY")!.trim(), timeout: 150_000, maxRetries: 1 }));

export async function writeSiteTexts(brief: CopyBrief): Promise<SiteTexts> {
  const response = await anthropic().beta.messages.parse({
    model: AI_MODEL,
    max_tokens: 16000,
    // Copy writing: medium effort is plenty; it keeps the wait in the wizard short.
    output_config: { effort: "medium", format: betaZodOutputFormat(SiteTextsSchema) },
    // If the model declines for policy reasons, Anthropic retries on its recommended fallback.
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system: [{ type: "text", text: SYSTEM, cache_control: { type: "ephemeral" } }],
    messages: [{ role: "user", content: `Skriv teksterne til hjemmesiden ud fra denne brief.\n\n${briefText(brief)}` }],
  });
  if (response.stop_reason === "refusal") throw new Error("AI'en ville ikke skrive teksterne.");
  if (response.stop_reason === "max_tokens") throw new Error("Teksterne blev for lange.");
  const out = response.parsed_output;
  if (!out) throw new Error("AI'en svarede ikke i det forventede format.");
  return sanitize(out, brief);
}

// Keeps the result inside the rules even if the model strays: service titles exactly as given,
// three reasons and situations, and short SEO fields.
export function sanitize(t: SiteTexts, brief: CopyBrief): SiteTexts {
  const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);
  return {
    ...t,
    services: brief.services.map((s, i) => {
      const w = t.services.find((x) => x.title === s.title) ?? t.services[i];
      return { title: s.title, text: w?.text || s.text, intro: w?.intro ?? "", points: (w?.points ?? []).slice(0, 4), details: w?.details ?? "", faq: (w?.faq ?? []).slice(0, 3) };
    }),
    why: { ...t.why, items: t.why.items.slice(0, 3) },
    help: { ...t.help, items: t.help.items.slice(0, 3) },
    faq: t.faq.slice(0, 6),
    seo: { title: clip(t.seo.title, 60), description: clip(t.seo.description, 155) },
  };
}

const SectionTextSchema = z.object({ heading: z.string(), body: z.string() });
export type SectionText = z.infer<typeof SectionTextSchema>;

// "Skriv ny tekst" in the editor: a new heading and text for one section, different from the current.
export async function rewriteSection(brief: CopyBrief, section: { label: string; heading: string; body: string }): Promise<SectionText> {
  const response = await anthropic().beta.messages.parse({
    model: AI_MODEL,
    max_tokens: 8000,
    output_config: { effort: "low", format: betaZodOutputFormat(SectionTextSchema) },
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system: [{ type: "text", text: SYSTEM, cache_control: { type: "ephemeral" } }],
    messages: [
      {
        role: "user",
        content: `Skriv en ny overskrift og tekst til sektionen "${section.label}" på hjemmesiden. Den skal sige det samme som før, men med andre ord, og passe til virksomheden. Hold samme længde som den nuværende tekst (er den tom, så skriv en kort tekst eller lad den være tom, hvis sektionen ikke behøver en).\n\nNuværende overskrift: ${section.heading}\nNuværende tekst: ${section.body || "(ingen)"}\n\n${briefText(brief)}`,
      },
    ],
  });
  if (response.stop_reason === "refusal") throw new Error("AI'en ville ikke skrive teksten.");
  const out = response.parsed_output;
  if (!out?.heading.trim()) throw new Error("AI'en svarede ikke i det forventede format.");
  return { heading: out.heading.trim(), body: out.body.trim() };
}

// For the admin: one tiny request that shows whether the key and the model work.
export async function diagnoseAi(): Promise<{ ok: boolean; message: string }> {
  if (!aiEnabled()) return { ok: false, message: "ANTHROPIC_API_KEY er ikke sat på serveren. Tilføj den i Render → Environment." };
  try {
    const r = await anthropic().messages.create({ model: AI_MODEL, max_tokens: 2000, output_config: { effort: "low" }, messages: [{ role: "user", content: "Svar kun med ordet: klar" }] });
    const text = r.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("").trim();
    return { ok: true, message: `AI virker (${AI_MODEL}). Svar: "${text.slice(0, 40)}"` };
  } catch (e) {
    if (e instanceof Anthropic.AuthenticationError) return { ok: false, message: "Nøglen afvises. Tjek, at det er en API-nøgle fra console.anthropic.com (ikke en admin-nøgle)." };
    if (e instanceof Anthropic.PermissionDeniedError) return { ok: false, message: "Nøglen har ikke adgang til modellen. Tjek workspace og rettigheder." };
    if (e instanceof Anthropic.RateLimitError) return { ok: false, message: "Grænsen er nået, eller der mangler kredit. Tjek Billing og Limits i Anthropic Console." };
    if (e instanceof Anthropic.BadRequestError) return { ok: false, message: `Anthropic afviste forespørgslen: ${e.message}` };
    if (e instanceof Anthropic.APIError) return { ok: false, message: `Anthropic svarede med fejl ${e.status}: ${e.message}` };
    return { ok: false, message: `Serveren kunne ikke nå Anthropic: ${e instanceof Error ? e.message : String(e)}` };
  }
}
