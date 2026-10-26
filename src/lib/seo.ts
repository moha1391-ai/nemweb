// The Google module's SEO check, in the spirit of Yoast, Rank Math and AIOSEO: a score from 0 to
// 100 and a list of checks, each with plain advice and where in the editor to fix it. It reads
// the site document itself (no crawling), so it runs in the editor as the customer types, and
// on the server for the scan history. Things NemWeb already does for every site (https, mobile,
// speed, structured data) are listed as handled, so the customer sees them without worrying.
import { INDUSTRIES, type Site } from "./site";

export type CheckStatus = "good" | "ok" | "bad";
export type SeoCategory = "basis" | "indhold" | "lokal" | "billeder" | "teknisk";

// Where a check is fixed: a panel in the editor (and the Google panel's own tabs), or a portal page.
export type SeoFix =
  | { kind: "google"; tab: "soegeord" | "billeder" }
  | { kind: "panel"; panel: "business" | "services" | "sections" | "gallery" }
  | { kind: "section"; type: "hero" | "about" | "faq" }
  | { kind: "page"; to: "/portal/anmeldelser" };

export interface SeoCheck {
  id: string;
  category: SeoCategory;
  status: CheckStatus;
  title: string;
  advice: string;
  // How much the check counts in the score (handled-by-NemWeb checks count a little).
  weight: number;
  fix?: SeoFix | undefined;
}

export interface SeoReport {
  score: number;
  checks: SeoCheck[];
  keyword: string;
  words: number;
}

export const CATEGORY_LABEL: Record<SeoCategory, string> = {
  basis: "Titel, beskrivelse og søgeord",
  indhold: "Indhold",
  lokal: "Lokal synlighed",
  billeder: "Billeder",
  teknisk: "Teknik (klaret af NemWeb)",
};

export interface SeoContext {
  // Reviews shown on the site (from the reviews table in the portal).
  reviews?: number | undefined;
  published?: boolean | undefined;
}

/* ---------- Text helpers ---------- */

const norm = (s: string) => s.toLowerCase().normalize("NFC");
export const words = (s: string) => norm(s).match(/[a-z0-9æøåäöüé]+/g) ?? [];

// The keyword's words, without small filler words ("i", "og", "til" …), which Google ignores too.
const FILLER = new Set(["i", "og", "til", "på", "for", "en", "et", "med", "af", "the", "in"]);
const keyWords = (keyword: string) => words(keyword).filter((w) => w.length > 1 && !FILLER.has(w));

// Danish bends its words ("frisør", "frisøren", "frisører"), so a word counts when a word in the
// text starts with it.
function has(text: string, keyword: string): "all" | "some" | "none" {
  const kw = keyWords(keyword);
  if (!kw.length) return "none";
  const ws = words(text);
  const found = kw.filter((k) => ws.some((w) => w.startsWith(k)));
  return found.length === kw.length ? "all" : found.length ? "some" : "none";
}

const slugWords = (slug: string) => slug.split("-").filter(Boolean).join(" ");

// All the text on the front page and on the services' own pages.
export function siteText(site: Site) {
  const headings: string[] = [];
  const paragraphs: string[] = [];
  const servicePages: { title: string; words: number }[] = [];
  for (const s of site.sections) {
    if (s.heading.trim()) headings.push(s.heading);
    if (s.body.trim()) paragraphs.push(s.body);
    for (const it of s.items ?? []) {
      if (it.title.trim()) headings.push(it.title);
      if (it.text.trim()) paragraphs.push(it.text);
      if (s.type === "services" && it.title.trim()) {
        const own = [it.intro, it.details, ...(it.points ?? []), ...(it.faq ?? []).flatMap((q) => [q.title, q.text])].filter(Boolean).join(" ");
        servicePages.push({ title: it.title, words: words(own).length });
      }
    }
  }
  return { headings, paragraphs, servicePages, all: [...headings, ...paragraphs].join(" ") };
}

// Average words per sentence; long sentences are harder to read, on a phone above all.
export function sentenceLength(text: string): number {
  const sentences = text.split(/[.!?]+(?:\s|$)/).map((s) => words(s).length).filter((n) => n > 0);
  return sentences.length ? sentences.reduce((a, b) => a + b, 0) / sentences.length : 0;
}

/* ---------- Keyword suggestions ---------- */

// What a customer would type into Google: the trade, and the services, with the town.
export function keywordSuggestions(site: Site): string[] {
  const b = site.business;
  const town = b.location.split(",")[0]?.trim() ?? "";
  const trade = (b.trade || INDUSTRIES.find((i) => i.id === b.industry)?.label || "").split("/")[0]!.trim().toLowerCase();
  const services = (site.sections.find((s) => s.type === "services")?.items ?? []).map((i) => i.title.trim().toLowerCase()).filter((t) => t && t.split(" ").length <= 3);
  const base = [trade, ...services].filter(Boolean);
  const out = base.map((t) => (town && !/hele landet/i.test(town) ? `${t} ${town}` : t));
  return [...new Set(out)].slice(0, 5);
}

// A title and description built from the keyword, for the "Foreslå" button.
export function suggestMeta(site: Site, keyword: string): { title: string; description: string } {
  const b = site.business;
  const kw = keyword.trim();
  const cap = kw.charAt(0).toUpperCase() + kw.slice(1);
  // Short titles get the first services after the name, as long as it all fits in 60 characters.
  let title = kw ? `${cap} | ${b.name}` : b.name;
  const services = (site.sections.find((s) => s.type === "services")?.items ?? []).map((i) => i.title.trim()).filter(Boolean);
  for (let n = Math.min(3, services.length); n > 0 && title.length < 30; n--) {
    const list = services.slice(0, n);
    const more = `${title} – ${list.length > 1 ? `${list.slice(0, -1).join(", ")} og ${list.at(-1)!.toLowerCase()}` : list[0]}`;
    if (more.length <= 60) title = more;
  }
  title = title.slice(0, 60);
  const hero = site.sections.find((s) => s.type === "hero");
  const lead = (b.description || hero?.body || "").trim().replace(/\s+/g, " ");
  const contact = b.phone ? ` Ring ${b.phone}.` : "";
  let description = `${kw ? `${cap} hos ${b.name}. ` : ""}${lead}`.trim();
  if (description.length + contact.length <= 155) description += contact;
  if (description.length > 155) description = `${description.slice(0, 152).replace(/\s+\S*$/, "")} …`;
  return { title, description };
}

/* ---------- The check ---------- */

const POINTS: Record<CheckStatus, number> = { good: 1, ok: 0.5, bad: 0 };

export function seoReport(site: Site, ctx: SeoContext = {}): SeoReport {
  const b = site.business;
  const keyword = (site.seo.keyword ?? "").trim();
  const title = site.seo.title.trim();
  const desc = site.seo.description.trim();
  const hero = site.sections.find((s) => s.type === "hero");
  const text = siteText(site);
  const total = words(text.all).length;
  const checks: SeoCheck[] = [];
  const add = (c: SeoCheck) => checks.push(c);
  const kwFix: SeoFix = { kind: "google", tab: "soegeord" };

  /* Titel, beskrivelse og søgeord */
  const tl = title.length;
  add({
    id: "title-length", category: "basis", weight: 3, fix: kwFix,
    status: tl >= 30 && tl <= 60 ? "good" : tl >= 15 && tl <= 70 ? "ok" : "bad",
    title: !tl ? "Siden mangler en titel" : tl > 60 ? `Titlen er for lang (${tl} tegn)` : tl < 30 ? `Titlen er kort (${tl} tegn)` : `Titlen har en god længde (${tl} tegn)`,
    advice: "Titlen er den blå overskrift i Google. Hold den mellem 30 og 60 tegn, så den ikke bliver skåret af.",
  });
  const dl = desc.length;
  add({
    id: "description-length", category: "basis", weight: 3, fix: kwFix,
    status: dl >= 120 && dl <= 155 ? "good" : dl >= 70 && dl <= 170 ? "ok" : "bad",
    title: !dl ? "Siden mangler en beskrivelse" : dl > 155 ? `Beskrivelsen er for lang (${dl} tegn)` : dl < 120 ? `Beskrivelsen er kort (${dl} tegn)` : `Beskrivelsen har en god længde (${dl} tegn)`,
    advice: "Beskrivelsen er teksten under titlen i Google. 120 til 155 tegn, der fortæller, hvad I tilbyder, og hvorfor man skal klikke.",
  });
  add({
    id: "keyword", category: "basis", weight: 4, fix: kwFix,
    status: keyword ? "good" : "bad",
    title: keyword ? `Søgeord: "${keyword}"` : "Vælg et søgeord",
    advice: "Søgeordet er det, kunderne skriver i Google, når de leder efter jer, fx \"frisør Horsens\". Alle de andre råd bruger det.",
  });
  if (keyword) {
    const inTitle = has(title, keyword);
    add({
      id: "keyword-title", category: "basis", weight: 4, fix: kwFix,
      status: inTitle === "all" ? "good" : inTitle === "some" ? "ok" : "bad",
      title: inTitle === "all" ? "Søgeordet står i titlen" : "Søgeordet står ikke i titlen",
      advice: "Google lægger mest vægt på titlen. Sæt søgeordet tidligt i den.",
    });
    const inDesc = has(desc, keyword);
    add({
      id: "keyword-description", category: "basis", weight: 2, fix: kwFix,
      status: inDesc === "all" ? "good" : inDesc === "some" ? "ok" : "bad",
      title: inDesc === "all" ? "Søgeordet står i beskrivelsen" : "Søgeordet står ikke i beskrivelsen",
      advice: "Google fremhæver søgeordet med fed i beskrivelsen, og det får flere til at klikke.",
    });
    const inTop = has(`${hero?.heading ?? ""} ${hero?.body ?? ""}`, keyword);
    add({
      id: "keyword-top", category: "basis", weight: 3, fix: { kind: "section", type: "hero" },
      status: inTop === "all" ? "good" : inTop === "some" ? "ok" : "bad",
      title: inTop === "all" ? "Søgeordet står øverst på siden" : "Søgeordet står ikke øverst på siden",
      advice: "Skriv søgeordet i overskriften eller teksten i topsektionen. Det fortæller både Google og de besøgende, at de er det rigtige sted.",
    });
    const inHeadings = has(text.headings.slice(1).join(" "), keyword);
    add({
      id: "keyword-headings", category: "indhold", weight: 2, fix: { kind: "panel", panel: "sections" },
      status: inHeadings === "all" ? "good" : inHeadings === "some" ? "ok" : "bad",
      title: inHeadings === "all" ? "Søgeordet står i en mellemoverskrift" : "Søgeordet står ikke i mellemoverskrifterne",
      advice: "Brug søgeordet (eller dele af det) i en af sektionernes overskrifter, fx \"Din frisør i Horsens\".",
    });
    const kw = keyWords(keyword);
    const ws = words(text.all);
    const hits = ws.filter((w) => w.startsWith(kw[0] ?? "\u0000")).length;
    const density = ws.length ? (hits / ws.length) * 100 : 0;
    add({
      id: "keyword-density", category: "indhold", weight: 2, fix: { kind: "panel", panel: "sections" },
      status: density > 4 ? "bad" : hits >= 2 ? "good" : hits === 1 ? "ok" : "bad",
      title: density > 4 ? "Søgeordet står der for mange gange" : hits >= 2 ? `Søgeordet står ${hits} gange i teksten` : hits === 1 ? "Søgeordet står kun én gang i teksten" : "Søgeordet står ikke i teksten",
      advice: density > 4 ? "Skriv naturligt. Gentager man søgeordet for tit, ser Google det som spam." : "Brug søgeordet et par gange i teksterne, der hvor det falder naturligt.",
    });
    const inSlug = has(slugWords(site.seo.slug), keyword);
    add({
      id: "keyword-slug", category: "basis", weight: 1, fix: kwFix,
      status: inSlug === "none" ? "ok" : "good",
      title: inSlug === "none" ? "Søgeordet står ikke i adressen" : "Søgeordet står i adressen",
      advice: "Et ord fra søgeordet i adressen hjælper lidt. Skift kun adressen, før siden er udgivet, så gamle links ikke går i stykker.",
    });
  }
  add({
    id: "title-name", category: "basis", weight: 1, fix: kwFix,
    status: has(title, b.name) === "all" ? "good" : "ok",
    title: has(title, b.name) === "all" ? "Firmanavnet står i titlen" : "Firmanavnet står ikke i titlen",
    advice: "Med navnet i titlen kan kunder, der kender jer, nemt finde jer igen, fx \"Dameklip i Horsens | Salon Lyng\".",
  });

  /* Indhold */
  add({
    id: "words", category: "indhold", weight: 3, fix: { kind: "panel", panel: "sections" },
    status: total >= 400 ? "good" : total >= 250 ? "ok" : "bad",
    title: `${total} ord på forsiden`,
    advice: "Google forstår siden bedre, når der er noget at læse: mindst 400 ord om jeres ydelser, jer selv og området. Tilføj fx Om os eller Spørgsmål og svar.",
  });
  if (text.servicePages.length) {
    const thin = text.servicePages.filter((p) => p.words < 80);
    add({
      id: "service-pages", category: "indhold", weight: 3, fix: { kind: "panel", panel: "services" },
      status: !thin.length ? "good" : thin.length < text.servicePages.length ? "ok" : "bad",
      title: !thin.length ? "Alle ydelser har deres egen side med tekst" : `${thin.length} af ${text.servicePages.length} ydelser har for lidt tekst på deres egen side`,
      advice: `Hver ydelse har sin egen side, som Google kan vise, når nogen søger på netop den. Skriv mindst 80 ord om den: hvad den indeholder, for hvem, og hvad den koster.${thin.length ? ` Mangler: ${thin.slice(0, 3).map((p) => p.title).join(", ")}.` : ""}`,
    });
  }
  const faq = (site.sections.find((s) => s.type === "faq")?.items ?? []).filter((q) => q.title.trim() && q.text.trim()).length;
  add({
    id: "faq", category: "indhold", weight: 2, fix: { kind: "section", type: "faq" },
    status: faq >= 3 ? "good" : faq ? "ok" : "bad",
    title: faq >= 3 ? `${faq} spørgsmål og svar` : faq ? `Kun ${faq} spørgsmål og svar` : "Ingen spørgsmål og svar",
    advice: "Spørgsmål og svar svarer på det, folk søger på (\"hvad koster …\", \"hvor lang tid tager …\"), og Google kan vise dem direkte i søgeresultatet.",
  });
  const avg = sentenceLength(text.paragraphs.join(". "));
  add({
    id: "readability", category: "indhold", weight: 1, fix: { kind: "panel", panel: "sections" },
    status: avg <= 18 ? "good" : avg <= 24 ? "ok" : "bad",
    title: avg <= 18 ? "Teksterne er lette at læse" : `Sætningerne er lange (${Math.round(avg)} ord i gennemsnit)`,
    advice: "Korte sætninger er lettere at læse på en telefon. Sigt efter under 18 ord pr. sætning.",
  });

  /* Lokal synlighed */
  const town = b.location.split(",")[0]?.trim() ?? "";
  const local = town && !/hele landet/i.test(town);
  if (local) {
    const inTitle = has(title, town) === "all";
    const inText = has(text.all, town) === "all";
    add({
      id: "town", category: "lokal", weight: 3, fix: kwFix,
      status: inTitle ? "good" : inText ? "ok" : "bad",
      title: inTitle ? `${town} står i titlen` : inText ? `${town} står i teksten, men ikke i titlen` : `${town} står ikke på siden`,
      advice: "De fleste søger lokalt (\"elektriker Vejle\"). Nævn byen i titlen og i teksterne, så Google ved, hvor I arbejder.",
    });
  }
  add({
    id: "contact", category: "lokal", weight: 3, fix: { kind: "panel", panel: "business" },
    status: b.phone && (b.address || b.location) ? "good" : b.phone || b.address ? "ok" : "bad",
    title: b.phone && (b.address || b.location) ? "Telefon og adresse er udfyldt" : "Telefon eller adresse mangler",
    advice: "Navn, adresse og telefon skal stå på siden og være de samme som på jeres Google-profil. Det styrker jer i Google Maps.",
  });
  if (b.address)
    add({
      id: "hours", category: "lokal", weight: 1, fix: { kind: "panel", panel: "business" },
      status: b.hours?.some((d) => !d.closed) ? "good" : "bad",
      title: b.hours?.some((d) => !d.closed) ? "Åbningstiderne er udfyldt" : "Åbningstiderne mangler",
      advice: "Åbningstider bliver vist i Google, og de besøgende leder efter dem.",
    });
  const reviews = ctx.reviews ?? 0;
  add({
    id: "reviews", category: "lokal", weight: 3, fix: { kind: "page", to: "/portal/anmeldelser" },
    status: reviews >= 10 ? "good" : reviews >= 3 ? "ok" : "bad",
    title: reviews ? `${reviews} ${reviews === 1 ? "anmeldelse" : "anmeldelser"} på siden` : "Ingen anmeldelser på siden",
    advice: "Anmeldelser giver tillid og stjerner i søgeresultatet. Bed jeres tilfredse kunder om en anmeldelse, og læg dem på siden.",
  });
  add({
    id: "google-profile", category: "lokal", weight: 2, fix: { kind: "panel", panel: "business" },
    status: b.googlePlaceId ? "good" : "ok",
    title: b.googlePlaceId ? "Forbundet med jeres Google-profil" : "Har I en Google Virksomhedsprofil?",
    advice: "En gratis Google Virksomhedsprofil (business.google.com) får jer på Google Maps. Sæt linket til jeres hjemmeside ind i profilen.",
  });

  /* Billeder */
  const images = siteImages(site);
  if (hero)
    add({
      id: "own-photos", category: "billeder", weight: 2, fix: { kind: "section", type: "hero" },
      status: hero.image && !site.credits?.[hero.image] ? "good" : "ok",
      title: hero.image && !site.credits?.[hero.image] ? "Topbilledet er jeres eget" : "Topbilledet er et fotobanksbillede",
      advice: "Egne billeder af jer, jeres arbejde og jeres lokaler giver mere tillid og kan blive vist i Googles billedsøgning.",
    });
  if (images.length) {
    const described = images.filter((u) => site.imageAlts?.[u]?.trim()).length;
    add({
      id: "alt-texts", category: "billeder", weight: 2, fix: { kind: "google", tab: "billeder" },
      status: described === images.length ? "good" : described ? "ok" : "bad",
      title: described === images.length ? "Alle billeder har en beskrivelse" : `${images.length - described} af ${images.length} billeder mangler en beskrivelse`,
      advice: `Google kan ikke se billeder, kun læse om dem. Beskriv kort, hvad billedet viser, fx "Frisør klipper dame i salonen i Horsens".`,
    });
  }
  add({
    id: "logo", category: "billeder", weight: 1, fix: { kind: "panel", panel: "business" },
    status: b.logo ? "good" : "ok",
    title: b.logo ? "Logoet er sat ind" : "Intet logo",
    advice: "Logoet bliver brugt i Google, når der vises oplysninger om jer.",
  });

  /* Teknik: handled for every site */
  add({
    id: "published", category: "teknisk", weight: 2,
    status: ctx.published ? "good" : "ok",
    title: ctx.published ? "Siden er udgivet, og Google kan finde den" : "Siden er ikke udgivet endnu",
    advice: ctx.published ? "Vi beder Google om at besøge siden, når den bliver udgivet." : "Google kan først finde siden, når den er udgivet.",
  });
  for (const [id, t] of [
    ["https", "Sikker forbindelse (https)"],
    ["mobile", "Tilpasset mobil"],
    ["speed", "Hurtig indlæsning"],
    ["schema", "Strukturerede data til Google (firma, åbningstider, anmeldelser, spørgsmål)"],
  ] as const)
    add({ id, category: "teknisk", weight: 0.5, status: "good", title: t, advice: "Det sørger NemWeb for på alle sider." });

  const sum = checks.reduce((a, c) => a + c.weight, 0);
  const got = checks.reduce((a, c) => a + c.weight * POINTS[c.status], 0);
  return { score: Math.round((got / sum) * 100), checks, keyword, words: total };
}

// The site's pictures (front page and services), each once.
export function siteImages(site: Site): string[] {
  const out: string[] = [];
  const push = (u: string | undefined) => { if (u && !out.includes(u)) out.push(u); };
  for (const s of site.sections) {
    push(s.image);
    for (const u of s.images ?? []) push(u);
    for (const it of s.items ?? []) push(it.image);
  }
  return out;
}

export const scoreTone = (score: number) => (score >= 80 ? "good" : score >= 50 ? "ok" : "bad");
export const scoreLabel = (score: number) => (score >= 80 ? "Godt" : score >= 50 ? "Kan forbedres" : "Trænger til arbejde");
