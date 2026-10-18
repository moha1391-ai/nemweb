import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import { ChevronRight, Globe, Smartphone, Search, Mail, PenLine, Check, X, Dices, ShieldCheck } from "lucide-react";
import { MarketingShell } from "@/components/marketing-shell";
import { PricingTable } from "@/components/pricing-table";
import { SiteRenderer } from "@/components/site-renderer";
import { ScaledPreview } from "@/components/scaled-preview";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { WIZARD_KEY, type Site } from "@/lib/site";
import { ELECTRICIANS, HERO_SITES } from "@/lib/showcase";
import { PERSONA_AXES } from "@/lib/design/persona";
import { artDataUri } from "@/lib/design/art";
import { GENES, HERO_LABELS } from "@/lib/design/dna";
import { FONTS } from "@/lib/design/fonts";
import { PALETTES } from "@/lib/design/palette";

// Real counts from the design engine, so the numbers stay true as it grows.
const ENGINE_FACTS = [
  { v: String(Object.keys(GENES.heroLayout.options).length), l: "Topsektioner" },
  { v: String(Object.keys(FONTS).length), l: "Skriftpar" },
  { v: String(Object.keys(PALETTES).length), l: "Farvestrategier" },
  { v: "0", l: "Opdigtede anmeldelser" },
];

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Websmed – en hjemmeside, der ligner jer" },
      { name: "description", content: "Websmed designer en hjemmeside til din virksomhed ud fra jeres personlighed. Tre forslag, ingen skabelon. Hosting, SEO og ændringer inkluderet – fra 119 kr./md." },
      { property: "og:title", content: "Websmed – din hjemmeside, ikke en skabelon" },
      { property: "og:description", content: "Professionelle hjemmesider til danske små virksomheder. Ingen to ens." },
    ],
  }),
  component: Index,
});

const FAQ = [
  ["Skal jeg kunne kode?", "Nej. Du svarer på nogle få spørgsmål om din virksomhed, og så designer vi tre forslag. Alt kan redigeres med klik."],
  ["Kommer min side til at ligne konkurrentens?", "Nej. Designet sammensættes ud fra jeres personlighed og sammenlignes med de sider, vi allerede har lavet i jeres branche, så det skiller sig ud."],
  ["Hvad koster det?", "Der er ingen oprettelsesgebyr. Du betaler et fast månedligt beløb, som dækker hosting, SSL og løbende ændringer."],
  ["Kan jeg bruge mit eget domæne?", "Ja. På Pro og Business kan du forbinde dit eget domæne eller bruge et gratis Websmed-subdomæne."],
  ["Hvem ejer indholdet?", "Det gør du. Tekster og billeder er dine, og du kan altid eksportere dem."],
  ["Kan jeg opsige?", "Ja, månedlige abonnementer kan opsiges til udgangen af måneden."],
];

// A desktop browser window around a live, scaled-down site.
function BrowserFrame({ site, className = "" }: { site: Site; className?: string }) {
  return (
    <div className={`overflow-hidden rounded-[22px] bg-card shadow-float ring-1 ring-foreground/[0.06] ${className}`}>
      <div className="flex items-center gap-1.5 border-b border-border/70 bg-secondary/80 px-4 py-2.5">
        <span className="h-2.5 w-2.5 rounded-full bg-foreground/15" />
        <span className="h-2.5 w-2.5 rounded-full bg-foreground/15" />
        <span className="h-2.5 w-2.5 rounded-full bg-foreground/15" />
        <span className="mx-auto rounded-md bg-background/80 px-10 py-0.5 text-[10px] text-muted-foreground">{site.seo.slug}.websmed.dk</span>
      </div>
      <ScaledPreview height={800}>
        <SiteRenderer site={site} />
      </ScaledPreview>
    </div>
  );
}

function PhoneFrame({ site, className = "" }: { site: Site; className?: string }) {
  return (
    <div className={`overflow-hidden rounded-[30px] border-[6px] border-foreground bg-foreground shadow-float ${className}`}>
      <div className="overflow-hidden rounded-[24px]">
        <ScaledPreview width={390} height={780}>
          <SiteRenderer site={site} compact />
        </ScaledPreview>
      </div>
    </div>
  );
}

function Tile({ className = "", children }: { className?: string; children: ReactNode }) {
  return <div className={`reveal overflow-hidden rounded-[28px] bg-card p-8 md:p-10 ${className}`}>{children}</div>;
}

function Index() {
  const nav = useNavigate();
  const [name, setName] = useState("");
  const start = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim()) {
      const prev = JSON.parse(localStorage.getItem(WIZARD_KEY) || "{}");
      localStorage.setItem(WIZARD_KEY, JSON.stringify({ ...prev, step: 0, data: { ...(prev.data ?? {}), business: { ...(prev.data?.business ?? {}), name: name.trim() } } }));
    }
    nav({ to: "/opret" });
  };
  const [main, left, right] = HERO_SITES as [Site, Site, Site];
  const artSample = ELECTRICIANS[1]!.theme;

  return (
    <MarketingShell>
      {/* Hero: one statement, one action, the product itself as the picture. */}
      <section className="overflow-hidden pt-16 text-center md:pt-24">
        <div className="container-page fade-up">
          <p className="eyebrow">Hjemmesider til små virksomheder</p>
          <h1 className="display-xl mx-auto mt-3 max-w-5xl">
            Din hjemmeside.
            <br />
            <span className="serif-accent text-primary">Ikke en skabelon.</span>
          </h1>
          <p className="lede mx-auto mt-6 max-w-2xl">Fortæl om din virksomhed. Websmed designer tre forslag, der passer til jer, og som ikke ligner konkurrentens.</p>
          <form onSubmit={start} className="mx-auto mt-9 flex max-w-md items-center gap-1 rounded-full border border-border bg-card p-1.5 shadow-card focus-within:ring-2 focus-within:ring-ring/40">
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Din virksomheds navn" aria-label="Virksomhedens navn" className="min-w-0 flex-1 bg-transparent px-4 text-[15px] outline-none placeholder:text-muted-foreground" />
            <button type="submit" className="shrink-0 rounded-full bg-primary px-5 py-2.5 text-[15px] font-medium text-primary-foreground transition hover:brightness-110">Lav min side</button>
          </form>
          <div className="mt-5 flex justify-center gap-6 text-[15px]">
            <a href="#eksempler" className="inline-flex items-center text-primary hover:underline">Se eksempler <ChevronRight className="h-4 w-4" /></a>
            <Link to="/priser" className="inline-flex items-center text-primary hover:underline">Priser <ChevronRight className="h-4 w-4" /></Link>
          </div>
        </div>
        <div className="container-page relative mt-16 md:mt-20">
          <div className="relative mx-auto max-w-5xl fade-up [animation-delay:150ms]">
            <BrowserFrame site={main} />
            <PhoneFrame site={left} className="absolute -bottom-10 -left-10 hidden w-[190px] lg:block" />
            <PhoneFrame site={right} className="absolute -right-10 -top-10 hidden w-[170px] lg:block" />
          </div>
        </div>
        <div className="h-24 md:h-32" />
        <div className="grid border-y border-border bg-secondary sm:grid-cols-4">
          {ENGINE_FACTS.map((f, i) => (
            <div key={f.l} className={`px-6 py-8 ${i ? "border-t border-border sm:border-l sm:border-t-0" : ""}`}>
              <div className="serif-accent text-5xl not-italic text-foreground">{f.v}</div>
              <div className="eyebrow mt-2 !text-muted-foreground">{f.l}</div>
            </div>
          ))}
        </div>
      </section>

      {/* The core promise, shown rather than claimed. */}
      <section id="eksempler" className="bg-ink py-24 text-ink-foreground md:py-36">
        <div className="container-page">
          <div className="reveal text-center">
            <h2 className="display-lg mx-auto max-w-4xl">
              Seks elektrikere.
              <br />
              <span className="serif-accent">Seks forskellige hjemmesider.</span>
            </h2>
            <p className="lede mx-auto mt-6 max-w-2xl !text-ink-foreground/65">Samme branche, forskellig personlighed. Hver side er designet af Websmed, så den ikke ligner de andre.</p>
          </div>
          <div className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {ELECTRICIANS.map((s) => (
              <figure key={s.business.name} className="reveal">
                <div className="overflow-hidden rounded-[18px] ring-1 ring-ink-foreground/10">
                  <ScaledPreview height={900}>
                    <SiteRenderer site={s} />
                  </ScaledPreview>
                </div>
                <figcaption className="mt-3 flex justify-between text-[13px]">
                  <span className="font-medium">{s.business.name}</span>
                  <span className="text-ink-foreground/55">{HERO_LABELS[s.theme.heroLayout]} · {s.business.location}</span>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* How it gets there, one idea per tile. */}
      <section className="bg-secondary py-24 md:py-36">
        <div className="container-page">
          <h2 className="display-lg reveal mx-auto max-w-3xl text-center">Designet til jer. <span className="serif-accent text-primary">Ikke til alle.</span></h2>
          <div className="mt-16 grid gap-5 lg:grid-cols-3">
            <Tile className="lg:col-span-2">
              <p className="text-[15px] font-semibold text-primary">Personlighed</p>
              <h3 className="mt-2 font-display text-3xl font-bold tracking-tight md:text-4xl">Fire skalaer. Ét udtryk.</h3>
              <p className="mt-3 max-w-md text-muted-foreground">I placerer virksomheden mellem klassisk og moderne, seriøs og legende. Det styrer layout, skrift, farver og former.</p>
              <div className="mt-8 max-w-lg space-y-4">
                {PERSONA_AXES.map((a, i) => (
                  <div key={a.key} className="grid grid-cols-[5.5rem_1fr_5.5rem] items-center gap-3 text-[13px] text-muted-foreground">
                    <span>{a.low}</span>
                    <span className="relative h-1.5 rounded-full bg-secondary">
                      <span className="absolute inset-y-0 left-0 rounded-full bg-primary" style={{ width: `${[72, 35, 60, 80][i]}%` }} />
                      <span className="absolute top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-border bg-card shadow-card" style={{ left: `${[72, 35, 60, 80][i]}%` }} />
                    </span>
                    <span className="text-right">{a.high}</span>
                  </div>
                ))}
              </div>
            </Tile>
            <Tile>
              <p className="text-[15px] font-semibold text-primary">Valgfrihed</p>
              <h3 className="mt-2 font-display text-3xl font-bold tracking-tight">Tre forslag.</h3>
              <p className="mt-3 text-muted-foreground">Ikke tre farvevarianter af samme side. Tre retninger med hver sit layout, skrift og billedsprog.</p>
              <div className="mt-8 flex -space-x-3">
                {HERO_SITES.map((s) => (
                  <span key={s.business.name} className="h-14 w-14 rounded-full border-4 border-card" style={{ background: `linear-gradient(135deg, ${s.theme.primary}, ${s.theme.background})` }} />
                ))}
              </div>
            </Tile>
            <Tile>
              <Dices className="h-8 w-8 text-primary" />
              <h3 className="mt-5 font-display text-3xl font-bold tracking-tight">Remix én ting ad gangen.</h3>
              <p className="mt-3 text-muted-foreground">Ny topsektion, ny skrift eller nye farver. Resten bliver, hvor det er.</p>
              <div className="mt-6 flex flex-wrap gap-2">
                {["Topsektion", "Skrift", "Farvestil", "Grafik", "Former"].map((c) => (
                  <span key={c} className="rounded-full bg-secondary px-3 py-1.5 text-[13px]">{c}</span>
                ))}
              </div>
            </Tile>
            <Tile className="p-0 md:p-0">
              <img src={artDataUri(artSample.art, artSample, "forside-grafik", 800, 420)} alt="" className="aspect-[800/420] w-full object-cover" />
              <div className="p-8 md:p-10">
                <h3 className="font-display text-3xl font-bold tracking-tight">Egen grafik.</h3>
                <p className="mt-3 text-muted-foreground">Ingen stockfotos, som tusind andre også bruger. Grafikken tegnes i sidens egen stil, indtil I uploader jeres egne billeder.</p>
              </div>
            </Tile>
            <Tile className="flex flex-col justify-between">
              <ShieldCheck className="h-8 w-8 text-primary" />
              <div className="mt-10">
                <h3 className="font-display text-3xl font-bold tracking-tight">Ærligt indhold.</h3>
                <p className="mt-3 text-muted-foreground">Vi opdigter aldrig anmeldelser, priser eller tal. Det, der mangler, beder vi jer om, før siden går live.</p>
              </div>
            </Tile>
          </div>
        </div>
      </section>

      {/* Steps */}
      <section className="py-24 md:py-36">
        <div className="container-page">
          <h2 className="display-lg reveal mx-auto max-w-3xl text-center">Fra idé til hjemmeside på få minutter.</h2>
          <div className="mt-16 grid gap-12 text-center md:grid-cols-3">
            {[
              ["1", "Fortæl om jer", "Navn, branche, område og hvad siden skal kunne. Det tager to minutter."],
              ["2", "Vælg en retning", "Tre forslag, der passer til jeres personlighed. Vælg det, der føles rigtigt."],
              ["3", "Ret til og gå live", "Klik på det, du vil ændre, eller bed assistenten om det på almindeligt dansk."],
            ].map(([n, h, b]) => (
              <div key={n} className="reveal">
                <div className="font-display text-7xl font-bold tracking-tighter text-foreground/15">{n}</div>
                <h3 className="mt-3 font-display text-2xl font-bold tracking-tight">{h}</h3>
                <p className="mx-auto mt-2 max-w-xs text-muted-foreground">{b}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Included */}
      <section className="bg-secondary py-24 md:py-32">
        <div className="container-page">
          <h2 className="display-lg reveal mx-auto max-w-3xl text-center">Alt det praktiske er med.</h2>
          <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
            {[
              [Globe, "Hosting & SSL", "Hurtig, sikker drift uden ekstra regninger."],
              [Smartphone, "Mobilvenlig", "Skarp på telefon, tablet og computer."],
              [Search, "SEO", "Titler, beskrivelser og sitemap fra start."],
              [Mail, "Kontaktformular", "Henvendelser direkte i indbakken."],
              [PenLine, "Løbende ændringer", "Ret selv, når som helst."],
            ].map(([Icon, h, b]) => {
              const I = Icon as typeof Globe;
              return (
                <div key={h as string} className="reveal rounded-[22px] bg-card p-6">
                  <I className="h-6 w-6 text-primary" />
                  <h3 className="mt-5 font-semibold">{h as string}</h3>
                  <p className="mt-1 text-[14px] text-muted-foreground">{b as string}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Comparison */}
      <section className="py-24 md:py-36">
        <div className="container-page max-w-4xl">
          <h2 className="display-lg reveal text-center">Websmed eller webbureau?</h2>
          <div className="reveal mt-14 overflow-hidden rounded-[22px] border border-border">
            <div className="grid grid-cols-3 gap-4 bg-secondary px-6 py-3 text-[13px] font-medium text-muted-foreground"><span /><span>Websmed</span><span>Webbureau</span></div>
            {[
              ["Pris for at komme i gang", "0 kr.", "15.000–40.000 kr."],
              ["Tid til første udkast", "Få minutter", "2–6 uger"],
              ["Ændringer", "Selv, når som helst", "Timepris"],
              ["Hosting & SSL", true, false],
              ["SEO-grundopsætning", true, "Ofte tilkøb"],
            ].map(([k, a, b]) => (
              <div key={k as string} className="grid grid-cols-3 gap-4 border-t border-border px-6 py-4 text-[15px]">
                <div className="font-medium">{k as string}</div>
                <div className="font-semibold text-primary">{a === true ? <Check className="h-5 w-5" /> : (a as string)}</div>
                <div className="text-muted-foreground">{b === false ? <X className="h-5 w-5" /> : (b as string)}</div>
              </div>
            ))}
          </div>
          <p className="mt-4 text-center text-[12px] text-muted-foreground">Bureaupriser er typiske markedspriser for en lille virksomhedsside i 2026.</p>
        </div>
      </section>

      {/* Pricing */}
      <section id="priser" className="bg-secondary py-24 md:py-36">
        <div className="container-page">
          <h2 className="display-lg reveal text-center">Enkle priser.</h2>
          <p className="lede mx-auto mb-12 mt-4 max-w-md text-center">Hosting, SSL og ændringer er altid med.</p>
          <PricingTable />
        </div>
      </section>

      {/* FAQ */}
      <section className="py-24 md:py-36">
        <div className="container-page max-w-3xl">
          <h2 className="display-lg reveal text-center">Spørgsmål og svar.</h2>
          <Accordion type="single" collapsible className="reveal mt-12">
            {FAQ.map(([q, a]) => (
              <AccordionItem key={q} value={q!}>
                <AccordionTrigger className="py-5 text-left text-[17px] font-medium">{q}</AccordionTrigger>
                <AccordionContent className="text-[15px] text-muted-foreground">{a}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
          <p className="mt-8 text-center text-[15px] text-muted-foreground">Andre spørgsmål? Skriv til <span className="font-medium text-foreground">hej@websmed.dk</span>.</p>
        </div>
      </section>

      {/* Closing call to action */}
      <section className="border-t border-border py-24 text-center md:py-32">
        <div className="container-page reveal">
          <h2 className="display-xl mx-auto max-w-4xl">Klar på <span className="serif-accent text-primary">få minutter.</span></h2>
          <p className="lede mx-auto mt-5 max-w-lg">Gratis at prøve. Intet kreditkort. Ingen binding.</p>
          <Link to="/opret" className="mt-9 inline-flex rounded-full bg-primary px-7 py-3.5 text-[17px] font-medium text-primary-foreground transition hover:brightness-110">Lav min hjemmeside</Link>
        </div>
      </section>
    </MarketingShell>
  );
}
