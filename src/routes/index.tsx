import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowRight, Globe, Smartphone, Search, Mail, PenLine, Check, X, Star } from "lucide-react";
import { MarketingShell } from "@/components/marketing-shell";
import { PricingTable } from "@/components/pricing-table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { TEMPLATES, WIZARD_KEY } from "@/lib/site";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Websmed – få en professionel hjemmeside med AI på få minutter" },
      { name: "description", content: "Websmed bygger en professionel hjemmeside til din virksomhed med AI. Hosting, SEO, kontaktformular og ændringer inkluderet – fra 119 kr./md." },
      { property: "og:title", content: "Websmed – hjemmeside med AI på få minutter" },
      { property: "og:description", content: "Professionelle hjemmesider til danske små virksomheder. Ingen kode, ingen bureau." },
    ],
  }),
  component: Index,
});

const FAQ = [
  ["Skal jeg kunne kode?", "Nej. Du svarer på nogle få spørgsmål om din virksomhed, og så bygger vi siden. Alt kan redigeres med klik."],
  ["Hvad koster det?", "Der er ingen oprettelsesgebyr. Du betaler et fast månedligt beløb, som dækker hosting, SSL og løbende ændringer."],
  ["Kan jeg bruge mit eget domæne?", "Ja. På Pro og Business kan du forbinde dit eget domæne, eller bruge et gratis Websmed-subdomæne."],
  ["Hvem ejer indholdet?", "Det gør du. Tekster og billeder er dine, og du kan altid eksportere dem."],
  ["Kan jeg opsige?", "Ja, månedlige abonnementer kan opsiges til udgangen af måneden."],
];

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

  return (
    <MarketingShell>
      {/* Hero */}
      <section className="container-page grid items-center gap-14 pb-20 pt-16 lg:grid-cols-[1.05fr_1fr] lg:pt-24">
        <div className="fade-up">
          <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
            <span className="h-1.5 w-1.5 rounded-full bg-primary" /> Til håndværkere, saloner, restauranter og rådgivere
          </span>
          <h1 className="mt-6 text-5xl font-bold leading-[1.02] md:text-6xl lg:text-7xl">
            Din nye hjemmeside. <span className="text-primary">Klar på minutter.</span>
          </h1>
          <p className="mt-6 max-w-lg text-lg text-muted-foreground">
            Fortæl os om din virksomhed – så skriver og designer Websmed en professionel hjemmeside med tekster, billeder og kontaktformular. Uden kode og uden bureau.
          </p>
          <form onSubmit={start} className="mt-8 flex max-w-md flex-col gap-2 sm:flex-row">
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Din virksomheds navn" className="h-12 bg-card text-base" aria-label="Virksomhedens navn" />
            <Button type="submit" size="lg" className="h-12 px-6">Lav min hjemmeside <ArrowRight className="h-4 w-4" /></Button>
          </form>
          <p className="mt-3 text-xs text-muted-foreground">Gratis at prøve · Intet kreditkort · Ingen binding</p>
        </div>
        <div className="relative fade-up [animation-delay:120ms]">
          <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-float">
            <div className="flex gap-1.5 border-b border-border px-4 py-3"><span className="h-2.5 w-2.5 rounded-full bg-border" /><span className="h-2.5 w-2.5 rounded-full bg-border" /><span className="h-2.5 w-2.5 rounded-full bg-border" /></div>
            <img src={TEMPLATES[0]!.image} alt="Eksempel på hjemmeside til elektriker" width={1280} height={800} className="aspect-[16/10] w-full object-cover" />
          </div>
          <div className="absolute -bottom-6 -left-6 hidden w-56 overflow-hidden rounded-xl border border-border bg-card shadow-float sm:block">
            <img src={TEMPLATES[3]!.image} alt="Eksempel på hjemmeside til skønhedssalon" loading="lazy" className="aspect-[4/3] w-full object-cover" />
            <div className="p-3 text-xs font-semibold">Salon Blush · Aarhus</div>
          </div>
        </div>
      </section>

      {/* Showcase */}
      <section className="border-y border-border bg-secondary/50 py-20">
        <div className="container-page">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className="max-w-xl text-4xl font-bold">Hjemmesider til alle slags små virksomheder</h2>
            <Link to="/skabeloner" className="text-sm font-semibold text-primary hover:underline">Se alle skabeloner →</Link>
          </div>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {TEMPLATES.map((t) => (
              <Link key={t.id} to="/skabeloner" className="group overflow-hidden rounded-2xl border border-border bg-card shadow-card">
                <img src={t.image} alt={t.industry} loading="lazy" className="aspect-[16/10] w-full object-cover transition duration-500 group-hover:scale-[1.03]" />
                <div className="flex items-center justify-between p-4">
                  <div><div className="font-semibold">{t.industry}</div><div className="text-xs text-muted-foreground">{t.style}</div></div>
                  <ArrowRight className="h-4 w-4 text-muted-foreground transition group-hover:translate-x-1 group-hover:text-primary" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* How */}
      <section className="container-page py-24">
        <h2 className="text-4xl font-bold">Sådan virker det</h2>
        <div className="mt-12 grid gap-8 md:grid-cols-3">
          {[
            ["01", "Fortæl om din virksomhed", "Navn, branche, område og hvad siden skal kunne. Det tager to minutter."],
            ["02", "Vi bygger din side", "Tekster, sidestruktur, farver og billeder sættes sammen til netop din forretning."],
            ["03", "Ret til og gå live", "Klik på det, du vil ændre – eller bed assistenten om det på almindeligt dansk."],
          ].map(([n, h, b]) => (
            <div key={n} className="border-t-2 border-foreground pt-6">
              <div className="font-display text-sm font-bold text-primary">{n}</div>
              <h3 className="mt-2 text-xl font-bold">{h}</h3>
              <p className="mt-2 text-muted-foreground">{b}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="bg-ink py-24 text-ink-foreground">
        <div className="container-page">
          <h2 className="max-w-2xl text-4xl font-bold">Alt det kedelige er inkluderet</h2>
          <div className="mt-12 grid gap-px overflow-hidden rounded-2xl bg-ink-foreground/10 sm:grid-cols-2 lg:grid-cols-5">
            {[
              [Globe, "Hosting & SSL", "Hurtig, sikker drift uden ekstra regninger."],
              [Smartphone, "Mobilvenlig", "Ser skarp ud på telefon, tablet og computer."],
              [Search, "SEO", "Titler, beskrivelser og sitemap fra start."],
              [Mail, "Kontaktformular", "Henvendelser direkte i din indbakke."],
              [PenLine, "Løbende ændringer", "Ret selv, når som helst."],
            ].map(([Icon, h, b]) => {
              const I = Icon as typeof Globe;
              return (
                <div key={h as string} className="bg-ink p-6">
                  <I className="h-5 w-5 text-accent" />
                  <h3 className="mt-4 font-semibold">{h as string}</h3>
                  <p className="mt-1 text-sm opacity-70">{b as string}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="container-page py-24">
        <h2 className="text-4xl font-bold">Små virksomheder, store resultater</h2>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {[
            ["Jeg havde siden oppe samme aften. Nu kommer halvdelen af mine opgaver via formularen.", "Morten, Elektriker i Odense"],
            ["Endelig en hjemmeside, jeg selv kan rette i. Ingen ventetid på et bureau.", "Sofie, Frisør i Aarhus"],
            ["Prisen er til at forstå, og siden ser dyrere ud, end den var.", "Ahmed, Rengøring i København"],
          ].map(([q, a]) => (
            <figure key={a} className="rounded-2xl border border-border bg-card p-7 shadow-card">
              <div className="flex gap-0.5 text-accent">{[...Array(5)].map((_, i) => <Star key={i} className="h-4 w-4 fill-current" />)}</div>
              <blockquote className="mt-4 text-lg leading-snug">“{q}”</blockquote>
              <figcaption className="mt-4 text-sm text-muted-foreground">{a}</figcaption>
            </figure>
          ))}
        </div>
        <p className="mt-4 text-xs text-muted-foreground">Eksempeludtalelser til illustration.</p>
      </section>

      {/* Comparison */}
      <section className="container-page pb-24">
        <h2 className="text-4xl font-bold">Websmed vs. traditionelt webbureau</h2>
        <div className="mt-10 overflow-hidden rounded-2xl border border-border bg-card">
          {[
            ["Pris for at komme i gang", "0 kr.", "15.000–40.000 kr."],
            ["Tid til første udkast", "Få minutter", "2–6 uger"],
            ["Ændringer", "Selv, når som helst", "Timepris"],
            ["Hosting & SSL", true, false],
            ["SEO-grundopsætning", true, "Ofte tilkøb"],
          ].map(([k, a, b], i) => (
            <div key={k as string} className={`grid grid-cols-3 gap-4 px-6 py-4 text-sm ${i ? "border-t border-border" : ""}`}>
              <div className="font-medium">{k as string}</div>
              <div className="font-semibold text-primary">{a === true ? <Check className="h-4 w-4" /> : (a as string)}</div>
              <div className="text-muted-foreground">{b === false ? <X className="h-4 w-4" /> : (b as string)}</div>
            </div>
          ))}
          <div className="grid grid-cols-3 gap-4 border-t border-border bg-secondary/60 px-6 py-3 text-xs uppercase tracking-wider text-muted-foreground"><span /><span>Websmed</span><span>Bureau</span></div>
        </div>
      </section>

      {/* Pricing */}
      <section id="priser" className="border-y border-border bg-secondary/50 py-24">
        <div className="container-page">
          <h2 className="text-center text-4xl font-bold">Enkle priser. Ingen overraskelser.</h2>
          <p className="mx-auto mb-10 mt-3 max-w-md text-center text-muted-foreground">Hosting, SSL og ændringer er altid med.</p>
          <PricingTable />
        </div>
      </section>

      {/* FAQ + contact */}
      <section className="container-page grid gap-14 py-24 lg:grid-cols-[1fr_1.4fr]">
        <div>
          <h2 className="text-4xl font-bold">Spørgsmål & svar</h2>
          <p className="mt-4 text-muted-foreground">Kan du ikke finde svaret? Skriv til <span className="font-semibold text-foreground">hej@websmed.dk</span> – vi svarer på hverdage inden for et par timer.</p>
          <Button asChild className="mt-8" size="lg"><Link to="/opret">Prøv det gratis <ArrowRight className="h-4 w-4" /></Link></Button>
        </div>
        <Accordion type="single" collapsible>
          {FAQ.map(([q, a]) => (
            <AccordionItem key={q} value={q!}>
              <AccordionTrigger className="text-left text-base">{q}</AccordionTrigger>
              <AccordionContent className="text-muted-foreground">{a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </section>
    </MarketingShell>
  );
}
