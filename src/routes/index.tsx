import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMemo, useState, type ReactNode } from "react";
import { ArrowRight, Check, ClipboardList, Eye, Palette, Layers, Dices, ImageIcon, ShieldCheck, Smartphone } from "lucide-react";
import { MarketingShell, CtaPill } from "@/components/marketing-shell";
import { PricingTable } from "@/components/pricing-table";
import { SiteRenderer } from "@/components/site-renderer";
import { ScaledPreview } from "@/components/scaled-preview";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { INDUSTRIES, WIZARD_KEY, type Site } from "@/lib/site";
import { getPublicConfig } from "@/functions/public";
import { electricians, heroSites } from "@/lib/showcase";
import { HERO_LABELS } from "@/lib/design/dna";
import { FONTS } from "@/lib/design/fonts";
import { PALETTES } from "@/lib/design/palette";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "NemWeb – en hjemmeside, der ligner jer" },
      { name: "description", content: "NemWeb designer en hjemmeside til din virksomhed ud fra jeres personlighed. Én gennemarbejdet side med tekster skrevet til jer. Hosting, SEO og ændringer inkluderet." },
      { property: "og:title", content: "NemWeb – din egen hjemmeside på få minutter" },
      { property: "og:description", content: "Professionelle hjemmesider til danske små virksomheder. Ingen to ens." },
    ],
  }),
  loader: () => getPublicConfig(),
  component: Index,
});


const FAQ = [
  ["Skal jeg kunne kode?", "Nej. Du svarer på nogle få spørgsmål om din virksomhed, og så laver vi en færdig hjemmeside med tekster skrevet til jer. Alt kan redigeres med klik."],
  ["Kommer min side til at ligne konkurrentens?", "Nej. Designet sammensættes ud fra jeres personlighed og sammenlignes med de sider, vi allerede har lavet i jeres branche, så det skiller sig ud."],
  ["Hvad koster det?", "Der er ingen oprettelsesgebyr. Du betaler et fast månedligt beløb, som dækker hosting, SSL og løbende ændringer."],
  ["Kan jeg bruge mit eget domæne?", "Ja. På Pro og Business kan du forbinde dit eget domæne eller bruge et gratis NemWeb-subdomæne."],
  ["Hvem ejer indholdet?", "Det gør du. Tekster og billeder er dine, og du kan altid eksportere dem."],
  ["Kan jeg opsige?", "Ja, månedlige abonnementer kan opsiges til udgangen af måneden."],
];

const FACTS: [typeof Palette, string, string][] = [
  [Palette, "Unikt design", "Layout, skrift og farver sammensættes ud fra jeres personlighed. Ingen fast skabelon."],
  [Layers, "Tekster skrevet til jer", "Teksterne skrives ud fra jeres svar, så siden lyder som jer. Ingen standardfraser."],
  [Dices, "Ret én ting ad gangen", "Ny topsektion, skrift eller farver med ét klik. Resten bliver, hvor det er."],
  [ImageIcon, "Billeder fra start", "Gratis fotos fra vores fotobank eller jeres egne billeder. Ikoner til jeres ydelser følger med."],
  [ShieldCheck, "Ærligt indhold", "Vi opdigter aldrig anmeldelser, priser eller tal. Det, der mangler, beder vi jer om."],
  [Smartphone, "Mobilvenlig", "Siden ser skarp ud på telefon, tablet og computer."],
];

function Tag({ children }: { children: ReactNode }) {
  return <span className="tag">{children}</span>;
}

function SiteCard({ site }: { site: Site }) {
  const industry = INDUSTRIES.find((i) => i.id === site.business.industry)?.label ?? "";
  return (
    <article className="overflow-hidden rounded-[26px] border border-border bg-card shadow-card">
      <div className="relative">
        <ScaledPreview height={760}>
          <SiteRenderer site={site} />
        </ScaledPreview>
        <span className="absolute bottom-3 left-3 rounded-full bg-card px-3 py-1 text-[12px] font-semibold shadow-card">
          {industry} <span className="mx-1 opacity-40">|</span> {site.business.location}
        </span>
      </div>
      <div className="p-6">
        <h3 className="font-display text-lg">{site.business.name}</h3>
        <p className="mt-1 text-[14px] text-muted-foreground">
          {HERO_LABELS[site.theme.heroLayout]} · {FONTS[site.theme.font].label} · {PALETTES[site.theme.palette].label}
        </p>
      </div>
    </article>
  );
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
  const { plans, templateOverrides } = Route.useLoaderData();
  const [a, b, c] = useMemo(() => heroSites(templateOverrides), [templateOverrides]) as [Site, Site, Site];
  const examples = useMemo(() => electricians(templateOverrides), [templateOverrides]);
  const FROM_PRICE = Math.min(...plans.map((p) => p.monthly));

  return (
    <MarketingShell>
      {/* Hero: promise and checklist on the left, the start form on the right. */}
      <section className="relative -mt-20 overflow-hidden pb-20 pt-36" style={{ background: "radial-gradient(ellipse at 15% 0%, oklch(0.88 0.11 62 / 0.5), transparent 55%), radial-gradient(ellipse at 90% 30%, oklch(0.92 0.07 70 / 0.5), transparent 50%)" }}>
        <div className="container-page grid grid-cols-1 items-center gap-14 lg:grid-cols-[1.3fr_1fr]">
          <div className="fade-up min-w-0">
            <h1 className="display-xl">
              Din egen hjemmeside
              <br />
              <span className="text-leaf">designet på få minutter</span>
            </h1>
            <ul className="mt-8 space-y-3 text-[16px]">
              {["Unikt design, der ikke ligner konkurrentens", "Hosting, SSL og SEO er inkluderet", "Ingen opstartspris. Ingen binding."].map((t) => (
                <li key={t} className="flex items-center gap-3">
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground"><Check className="h-3.5 w-3.5" /></span>
                  {t}
                </li>
              ))}
            </ul>
            {/* Real generated sites as floating cards. */}
            <div className="relative mt-12 hidden h-[300px] sm:block">
              <div className="absolute left-0 top-6 w-[52%] -rotate-2 overflow-hidden rounded-2xl border border-border bg-card shadow-float">
                <ScaledPreview height={820}><SiteRenderer site={a} /></ScaledPreview>
              </div>
              <div className="absolute left-[38%] top-0 w-[40%] rotate-2 overflow-hidden rounded-2xl border border-border bg-card shadow-float">
                <ScaledPreview height={820}><SiteRenderer site={b} /></ScaledPreview>
              </div>
              <div className="absolute bottom-0 right-0 w-[34%] -rotate-1 overflow-hidden rounded-2xl border border-border bg-card shadow-float">
                <ScaledPreview height={820}><SiteRenderer site={c} /></ScaledPreview>
              </div>
            </div>
          </div>

          <div className="relative min-w-0 fade-up [animation-delay:120ms]">
            <div className="absolute -top-7 right-1 z-10 sm:-right-3 grid h-24 w-24 rotate-12 place-items-center rounded-full bg-ink text-center font-display text-ink-foreground shadow-float">
              <div className="leading-tight">
                <div className="text-[11px] opacity-80">fra</div>
                <div className="text-2xl font-bold text-accent">{FROM_PRICE},-</div>
                <div className="text-[10px] opacity-80">pr. md.</div>
                <div className="text-[9px] opacity-70">ekskl. moms</div>
              </div>
            </div>
            <form onSubmit={start} className="rounded-[28px] border border-border bg-card p-8 text-center shadow-float md:p-10">
              <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-accent/40 text-primary"><Layers className="h-6 w-6" /></div>
              <div className="mt-4"><Tag>Hjemmesider til alle brancher</Tag></div>
              <h2 className="mt-4 font-display text-3xl">
                Lad os designe
                <br />
                <span className="text-leaf">jeres hjemmeside</span>
              </h2>
              <label htmlFor="hero-name" className="mt-7 block text-left text-[14px] font-semibold">Hvad hedder virksomheden?</label>
              <div className="mt-2 flex items-center gap-1 rounded-full border border-border bg-background p-1.5 focus-within:ring-2 focus-within:ring-ring/30">
                <input id="hero-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Indtast navn" className="min-w-0 flex-1 bg-transparent px-4 text-[15px] outline-none placeholder:text-muted-foreground" />
                <button type="submit" className="inline-flex shrink-0 items-center gap-1 rounded-full bg-primary px-5 py-2.5 font-display text-[14px] font-bold text-primary-foreground transition hover:brightness-110">Prøv gratis <ArrowRight className="h-4 w-4" /></button>
              </div>
              <div className="mt-7 grid grid-cols-2 gap-4 border-t border-border pt-6 text-left text-[13px]">
                <div className="flex items-center gap-2.5"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-secondary"><ClipboardList className="h-4 w-4" /></span>Svar på få spørgsmål (2 min.)</div>
                <div className="flex items-center gap-2.5"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-secondary"><Eye className="h-4 w-4" /></span>Se din side, før du beslutter dig</div>
              </div>
            </form>
          </div>
        </div>
      </section>

      {/* Examples: what the engine makes for one trade. */}
      <section className="py-24">
        <div className="container-page text-center">
          <Tag>Eksempler</Tag>
          <h2 className="display-xl mx-auto mt-4 max-w-3xl">
            Seks elektrikere.
            <br />
            <span className="text-leaf">Seks forskellige hjemmesider.</span>
          </h2>
          <p className="lede mx-auto mt-4 max-w-xl">Samme branche, forskellig personlighed. Alle seks sider er designet af NemWeb, så ingen af dem ligner de andre.</p>
        </div>
        <div className="container-page mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {examples.map((s) => (
            <SiteCard key={s.business.name} site={s} />
          ))}
        </div>
      </section>

      {/* Facts about the product, as a list of icon rows. */}
      <section className="container-page">
        <div className="rounded-[32px] bg-secondary px-6 py-14 md:px-14 md:py-20">
          <div className="text-center">
            <Tag>Derfor NemWeb</Tag>
            <h2 className="display-lg mt-4">Fakta om jeres nye hjemmeside</h2>
          </div>
          <div className="mt-12 grid gap-4 md:grid-cols-2">
            {FACTS.map(([Icon, h, t]) => (
              <div key={h} className="flex gap-4 rounded-2xl border border-border bg-card p-5 shadow-card">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-accent/35 text-primary"><Icon className="h-5 w-5" /></span>
                <div>
                  <h3 className="font-display text-[16px]">{h}</h3>
                  <p className="mt-1 text-[14px] text-muted-foreground">{t}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="priser" className="py-24">
        <div className="container-page">
          <div className="text-center">
            <Tag>Priser</Tag>
            <h2 className="display-xl mt-4">
              Enkle priser.
              <br />
              <span className="text-leaf">Alt er med.</span>
            </h2>
          </div>
          <div className="mt-12"><PricingTable plans={plans} /></div>
        </div>
      </section>

      {/* Comparison: our card in brand green, the old way in white, "VS" between them. */}
      <section className="container-page pb-24">
        <h2 className="display-lg mx-auto max-w-2xl text-center">NemWeb sammenlignet med et traditionelt webbureau</h2>
        <div className="relative mx-auto mt-12 grid max-w-4xl gap-5 md:grid-cols-2">
          {[
            { title: "NemWeb", dark: true, rows: [["Opbygning", "Designmotor + dig"], ["Første udkast", "Få minutter"], ["Ændringer", "Selv, når som helst"], ["Hosting & SSL", "Inkluderet"], ["Opstartspris", "0,-"]] },
            { title: "Traditionelt webbureau", dark: false, rows: [["Opbygning", "Manuelt arbejde"], ["Første udkast", "2–6 uger"], ["Ændringer", "Timepris"], ["Hosting & SSL", "Ofte tilkøb"], ["Opstartspris", "15.000–40.000,-"]] },
          ].map((col) => (
            <div key={col.title} className={`rounded-[26px] p-8 shadow-card ${col.dark ? "bg-ink text-ink-foreground" : "border border-border bg-card"}`}>
              <h3 className="font-display text-xl">{col.title}</h3>
              <dl className="mt-6">
                {col.rows.map(([k, v]) => (
                  <div key={k} className={`flex justify-between gap-4 border-t py-3.5 text-[15px] ${col.dark ? "border-ink-foreground/15" : "border-border"}`}>
                    <dt className="opacity-75">{k}</dt>
                    <dd className={`font-semibold ${col.dark ? "text-accent" : ""}`}>{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
          <span className="absolute left-1/2 top-1/2 hidden h-12 w-12 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-4 border-background bg-primary font-display text-sm font-bold text-primary-foreground md:grid">VS</span>
        </div>
        <p className="mt-4 text-center text-[13px] text-muted-foreground">Bureaupriser er typiske markedspriser for en lille virksomhedsside.</p>
      </section>

      {/* FAQ */}
      <section className="container-page grid gap-12 pb-24 lg:grid-cols-[1fr_1.4fr]">
        <div>
          <Tag>Spørgsmål</Tag>
          <h2 className="display-lg mt-4">
            Har du spørgsmål?
            <br />
            <span className="text-leaf">Vi har svarene.</span>
          </h2>
          <p className="lede mt-4">Kan du ikke finde svaret? Skriv til <span className="font-semibold text-foreground">hej@nemweb.dk</span>.</p>
        </div>
        <Accordion type="single" collapsible className="space-y-3">
          {FAQ.map(([q, a]) => (
            <AccordionItem key={q} value={q!} className="rounded-2xl border border-border bg-card px-5 shadow-card">
              <AccordionTrigger className="text-left font-display text-[16px] hover:no-underline">{q}</AccordionTrigger>
              <AccordionContent className="text-[15px] text-muted-foreground">{a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </section>

      {/* Closing call to action */}
      <section className="container-page">
        <div className="rounded-[32px] px-6 py-16 text-center md:py-20" style={{ background: "radial-gradient(ellipse at 50% 0%, oklch(0.88 0.11 62 / 0.55), transparent 70%), var(--color-secondary)" }}>
          <h2 className="display-xl mx-auto max-w-2xl">
            Klar til at komme i gang?
            <br />
            <span className="text-leaf">Det tager kun få minutter.</span>
          </h2>
          <p className="lede mx-auto mt-4 max-w-md">Gratis at prøve. Intet kreditkort. Ingen binding.</p>
          <CtaPill className="mt-8">Lav min hjemmeside</CtaPill>
        </div>
      </section>
    </MarketingShell>
  );
}
