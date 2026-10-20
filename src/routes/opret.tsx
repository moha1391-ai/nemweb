import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, Loader2, RefreshCw } from "lucide-react";
import { Logo } from "@/components/marketing-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { SiteRenderer } from "@/components/site-renderer";
import { ScaledPreview } from "@/components/scaled-preview";
import { GOALS, INDUSTRIES, PAGE_OPTIONS, WIZARD_KEY, buildSite, proposeDesigns, recommendPages, saveSite, templateFor, type IndustryId, type WizardData } from "@/lib/site";
import { NEUTRAL_PERSONA, PERSONA_AXES } from "@/lib/design/persona";
import { getPublicConfig } from "@/functions/public";
import { getCustomerMe } from "@/functions/auth";
import { portalCreateSite } from "@/functions/portal";
import { HERO_LABELS, SERVICES_LABELS, type Candidate } from "@/lib/design/dna";
import { FONTS } from "@/lib/design/fonts";
import { PALETTES } from "@/lib/design/palette";

export const Route = createFileRoute("/opret")({
  head: () => ({
    meta: [
      { title: "Opret din hjemmeside – NemWeb" },
      { name: "description", content: "Svar på få spørgsmål, og få en færdig hjemmeside til din virksomhed." },
      { property: "og:title", content: "Opret din hjemmeside – NemWeb" },
      { property: "og:description", content: "Få en færdig hjemmeside på få minutter." },
    ],
  }),
  loader: () => getPublicConfig(),
  component: Wizard,
});

const STEPS = ["Virksomhed", "Mål", "Udtryk", "Sider", "Byg"];

const EMPTY: WizardData = {
  // No preselected industry: a salon that skipped it got an electrician's texts.
  business: { name: "", industry: "" as IndustryId, description: "", location: "", phone: "", email: "", website: "" },
  goals: ["Få flere henvendelser"],
  persona: NEUTRAL_PERSONA,
  mode: "any",
  primary: "",
  audience: "",
  pages: [],
};

const MODES: { id: WizardData["mode"]; label: string }[] = [
  { id: "any", label: "Overrask mig" },
  { id: "light", label: "Lys" },
  { id: "dark", label: "Mørk" },
];
const SWATCHES = ["", "#1f4fd1", "#2f8f6b", "#c2372f", "#d4651c", "#111111", "#b5615a", "#c8a25a"];

function Wizard() {
  const nav = useNavigate();
  const [step, setStep] = useState(0);
  const [d, setD] = useState<WizardData>(EMPTY);
  const [loaded, setLoaded] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(WIZARD_KEY) || "{}");
      if (saved.data) setD({ ...EMPTY, ...saved.data, business: { ...EMPTY.business, ...saved.data.business }, persona: { ...NEUTRAL_PERSONA, ...saved.data.persona } });
      // The proposals themselves are not saved; after a reload the customer lands on the
      // step before, one click away from new proposals.
      if (typeof saved.step === "number") setStep(Math.min(saved.step, 3));
    } catch {}
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (loaded) localStorage.setItem(WIZARD_KEY, JSON.stringify({ step, data: d }));
  }, [d, step, loaded]);

  const setB = (k: keyof WizardData["business"], v: string) => setD((p) => ({ ...p, business: { ...p.business, [k]: v } }));
  const toggle = (k: "goals" | "pages", v: string) => setD((p) => ({ ...p, [k]: p[k].includes(v) ? p[k].filter((x) => x !== v) : [...p[k], v] }));

  const next = () => {
    setErr(null);
    if (step === 0) {
      if (!d.business.name.trim()) return setErr("Skriv virksomhedens navn.");
      if (!d.business.industry) return setErr("Vælg jeres branche, så teksterne passer til jer.");
      if (!d.business.location.trim()) return setErr("Skriv by eller område.");
      if (!d.business.phone.trim() && !d.business.email.trim()) return setErr("Angiv mindst telefon eller e-mail.");
      if (d.business.email && !/^\S+@\S+\.\S+$/.test(d.business.email)) return setErr("E-mailadressen ser forkert ud.");
    }
    if (step === 1 && !d.goals.length) return setErr("Vælg mindst ét mål.");
    if (step === 2 && !d.pages.length) setD((p) => ({ ...p, pages: recommendPages(p.business.industry, p.goals) }));
    if (step === 3 && !d.pages.includes("Forside")) return setErr("Forsiden skal være med.");
    setStep((s) => s + 1);
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="container-page flex h-16 items-center justify-between">
        <Logo />
        <Link to="/" className="text-sm text-muted-foreground hover:text-foreground">Afbryd</Link>
      </header>
      <div className={`container-page pb-20 pt-6 ${step === 4 ? "max-w-6xl" : "max-w-2xl"}`}>
        <ol className="mb-10 flex gap-2">
          {STEPS.map((s, i) => (
            <li key={s} className="flex-1">
              <div className={`h-1 rounded-full transition ${i <= step ? "bg-primary" : "bg-border"}`} />
              <div className={`mt-2 text-xs ${i === step ? "font-semibold text-foreground" : "text-muted-foreground"}`}>{s}</div>
            </li>
          ))}
        </ol>

        <div key={step} className="fade-up">
          {step === 0 && (
            <div className="space-y-5">
              <h1 className="text-4xl font-bold">Fortæl om din virksomhed</h1>
              <Field label="Virksomhedens navn *"><Input value={d.business.name} onChange={(e) => setB("name", e.target.value)} placeholder="Fx Jensens El" /></Field>
              <Field label="Branche *">
                <div className="flex flex-wrap gap-2">
                  {INDUSTRIES.map((i) => (
                    <Chip key={i.id} on={d.business.industry === i.id} onClick={() => setB("industry", i.id)}>{i.label}</Chip>
                  ))}
                </div>
              </Field>
              <Field label="Kort beskrivelse"><Textarea value={d.business.description} onChange={(e) => setB("description", e.target.value)} placeholder="Hvad laver I, og hvad gør jer gode?" rows={3} /></Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="By / område *"><Input value={d.business.location} onChange={(e) => setB("location", e.target.value)} placeholder="Fx Aarhus og omegn" /></Field>
                <Field label="Nuværende hjemmeside"><Input value={d.business.website} onChange={(e) => setB("website", e.target.value)} placeholder="valgfrit" /></Field>
                <Field label="Telefon"><Input value={d.business.phone} onChange={(e) => setB("phone", e.target.value)} placeholder="12 34 56 78" /></Field>
                <Field label="E-mail"><Input type="email" value={d.business.email} onChange={(e) => setB("email", e.target.value)} placeholder="kontakt@firma.dk" /></Field>
              </div>
            </div>
          )}
          {step === 1 && (
            <div className="space-y-5">
              <h1 className="text-4xl font-bold">Hvad skal hjemmesiden kunne?</h1>
              <p className="text-muted-foreground">Vælg gerne flere.</p>
              <div className="grid gap-3 sm:grid-cols-2">
                {GOALS.map((g) => (
                  <button key={g} onClick={() => toggle("goals", g)} className={`flex items-center justify-between rounded-xl border p-4 text-left transition ${d.goals.includes(g) ? "border-primary bg-primary/5" : "border-border bg-card hover:border-foreground/30"}`}>
                    <span className="font-medium">{g}</span>
                    {d.goals.includes(g) && <Check className="h-4 w-4 text-primary" />}
                  </button>
                ))}
              </div>
            </div>
          )}
          {step === 2 && (
            <div className="space-y-6">
              <h1 className="text-4xl font-bold">Hvordan skal den føles?</h1>
              <Field label="Personlighed">
                <p className="text-sm text-muted-foreground">Det er her, jeres side bliver forskellig fra konkurrenternes. Lad stå i midten, hvis I er i tvivl.</p>
                <div className="space-y-4 rounded-xl border border-border bg-card p-4">
                  {PERSONA_AXES.map((a) => (
                    <div key={a.key} className="grid grid-cols-[5.5rem_1fr_5.5rem] items-center gap-3 text-sm text-muted-foreground">
                      <span>{a.low}</span>
                      <Slider value={[d.persona[a.key]]} min={0} max={1} step={0.05} aria-label={`${a.low} til ${a.high}`} onValueChange={([v]) => setD((p) => ({ ...p, persona: { ...p.persona, [a.key]: v ?? 0.5 } }))} />
                      <span className="text-right">{a.high}</span>
                    </div>
                  ))}
                </div>
              </Field>
              <Field label="Lys eller mørk">
                <div className="flex flex-wrap gap-2">
                  {MODES.map((m) => (
                    <Chip key={m.id} on={d.mode === m.id} onClick={() => setD((p) => ({ ...p, mode: m.id }))}>{m.label}</Chip>
                  ))}
                </div>
              </Field>
              <Field label="Hovedfarve">
                <div className="flex flex-wrap gap-2">
                  {SWATCHES.map((c) => (
                    <button key={c || "auto"} onClick={() => setD((p) => ({ ...p, primary: c }))} aria-label={c || "Anbefalet"} className={`grid h-10 w-10 place-items-center rounded-full border-2 text-[10px] ${d.primary === c ? "border-foreground" : "border-transparent"}`} style={{ background: c || templateFor(d.business.industry).theme.primary }}>
                      {!c && <span className="rounded bg-card px-1">auto</span>}
                    </button>
                  ))}
                  <input type="color" value={d.primary || "#000000"} onChange={(e) => setD((p) => ({ ...p, primary: e.target.value }))} className="h-10 w-10 cursor-pointer rounded-full" aria-label="Vælg egen farve" />
                </div>
              </Field>
              <Field label="Målgruppe"><Input value={d.audience} onChange={(e) => setD((p) => ({ ...p, audience: e.target.value }))} placeholder="Fx boligejere og små erhvervskunder" /></Field>
              <p className="text-xs text-muted-foreground">Sprog: dansk. Logo-upload og flere sprog kommer snart.</p>
            </div>
          )}
          {step === 3 && (
            <div className="space-y-5">
              <h1 className="text-4xl font-bold">Foreslåede sider</h1>
              <p className="text-muted-foreground">Vi har valgt sider ud fra din branche og dine mål. Tilføj eller fjern efter behov.</p>
              <div className="grid gap-3 sm:grid-cols-2">
                {PAGE_OPTIONS.map((p) => (
                  <button key={p} onClick={() => toggle("pages", p)} className={`flex items-center justify-between rounded-xl border p-4 text-left transition ${d.pages.includes(p) ? "border-primary bg-primary/5" : "border-border bg-card"}`}>
                    <span className="font-medium">{p}</span>
                    {d.pages.includes(p) && <Check className="h-4 w-4 text-primary" />}
                  </button>
                ))}
              </div>
            </div>
          )}
          {step === 4 && <Generate data={d} onDone={(id, saved) => { localStorage.removeItem(WIZARD_KEY); if (saved) nav({ to: "/portal/sites/$siteId", params: { siteId: id } }); else nav({ to: "/editor/$siteId", params: { siteId: id } }); }} />}
        </div>

        {err && <p className="mt-6 rounded-lg bg-destructive/10 px-4 py-3 text-sm text-destructive">{err}</p>}

        {step < 4 && (
          <div className="mt-10 flex justify-between">
            <Button variant="ghost" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0}><ArrowLeft className="h-4 w-4" /> Tilbage</Button>
            <Button size="lg" onClick={next}>{step === 3 ? "Vis mine forslag" : "Næste"} <ArrowRight className="h-4 w-4" /></Button>
          </div>
        )}
      </div>
    </div>
  );
}

function Generate({ data, onDone }: { data: WizardData; onDone: (id: string, saved: boolean) => void }) {
  const tasks = ["Skriver tekster ud fra jeres oplysninger", "Omsætter personligheden til layout, skrift og farver", "Sammenligner med eksisterende sider, så forslagene ikke ligner dem", "Tegner grafik i hvert forslags egen stil"];
  const [done, setDone] = useState(0);
  const [round, setRound] = useState(0);
  const [proposals, setProposals] = useState<Candidate[] | null>(null);
  useEffect(() => {
    // Each status reflects a real step in assembling the proposals; the short pause keeps it readable.
    let i = 0;
    const found = proposeDesigns(data, `${data.business.name}|${Date.now()}`);
    const t = setInterval(() => {
      i++;
      setDone(i);
      if (i === tasks.length) {
        clearInterval(t);
        setProposals(found);
      }
    }, 380);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [round]);

  const { templateOverrides } = Route.useLoaderData();
  // Logged-in customers get the site saved on their account; otherwise it is a draft in
  // this browser, which the portal offers to import after signup.
  const choose = async (c: Candidate) => {
    const site = buildSite(data, c.design, templateOverrides);
    const me = await getCustomerMe().catch(() => null);
    if (me) {
      const { id } = await portalCreateSite({ data: { site: site as never } });
      return onDone(id, true);
    }
    saveSite(site);
    onDone(site.id, false);
  };

  if (!proposals)
    return (
      <div className="space-y-6">
        <h1 className="text-4xl font-bold">Vi designer {data.business.name}</h1>
        <ul className="space-y-3">
          {tasks.map((t, i) => (
            <li key={t} className={`flex items-center gap-3 text-sm transition ${i <= done ? "opacity-100" : "opacity-40"}`}>
              {i < done ? <Check className="h-4 w-4 text-primary" /> : i === done ? <Loader2 className="h-4 w-4 animate-spin text-primary" /> : <span className="h-4 w-4 rounded-full border border-border" />}
              {t}
            </li>
          ))}
        </ul>
      </div>
    );

  // Preview each design with the content the customer will actually get.
  const previews = proposals.map((c) => ({ c, site: buildSite(data, c.design, templateOverrides) }));
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-bold">Vælg en retning</h1>
          <p className="mt-2 text-muted-foreground">Tre forslag med hver sit layout, skrift, farver og grafik. Alt kan justeres bagefter.</p>
        </div>
        <Button variant="outline" onClick={() => { setProposals(null); setDone(0); setRound((r) => r + 1); }}><RefreshCw className="h-4 w-4" /> Tre nye forslag</Button>
      </div>
      <ProposalCarousel count={previews.length}>
        {previews.map(({ c, site }, i) => (
          <div key={c.design.seed} className="grid overflow-hidden rounded-2xl border border-border bg-card shadow-card lg:grid-cols-[1fr_280px]">
            {/* The whole proposed page; scroll inside it, swipe sideways for the next one. */}
            <div className="max-h-[68vh] overflow-y-auto overscroll-contain border-b border-border lg:border-b-0 lg:border-r" tabIndex={-1}>
              <ScaledPreview height={3400}>
                <SiteRenderer site={site} />
              </ScaledPreview>
            </div>
            <div className="flex flex-col gap-3 p-5">
              <div className="flex flex-wrap gap-1.5 text-xs">
                <span className="rounded-full bg-foreground px-2.5 py-1 font-semibold text-background">Forslag {i + 1}</span>
                <span className="rounded-full border border-border px-2.5 py-1 text-muted-foreground" title="Hvor godt designet passer til den personlighed, I har valgt">Match {Math.round(c.fit * 100)} %</span>
                <span className="rounded-full border border-border px-2.5 py-1 text-muted-foreground" title="Forskel fra den mest lignende side, der allerede findes">Unikhed {Math.round(c.novelty * 100)} %</span>
              </div>
              <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-xs">
                <dt className="text-muted-foreground">Top</dt><dd>{HERO_LABELS[c.design.heroLayout]}</dd>
                <dt className="text-muted-foreground">Ydelser</dt><dd>{SERVICES_LABELS[c.design.servicesLayout]}</dd>
                <dt className="text-muted-foreground">Skrift</dt><dd>{FONTS[c.design.font].label}</dd>
                <dt className="text-muted-foreground">Farver</dt><dd>{PALETTES[c.design.palette].label}</dd>
              </dl>
              <p className="text-xs text-muted-foreground">Scroll i forhåndsvisningen for at se hele siden.</p>
              <Button className="mt-auto" onClick={() => choose(c)}>Vælg forslag {i + 1}</Button>
            </div>
          </div>
        ))}
      </ProposalCarousel>
      <p className="rounded-lg bg-secondary px-4 py-3 text-xs text-muted-foreground">Demo: teksterne sammensættes ud fra branchen og jeres oplysninger. Ægte AI-skrevne tekster kobles på i fase 5.</p>
    </div>
  );
}

// One proposal at a time, side by side: swipe, arrows, the numbered tabs or the arrow keys.
function ProposalCarousel({ count, children }: { count: number; children: React.ReactNode }) {
  const track = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const go = (i: number) => {
    const el = track.current;
    if (!el) return;
    const next = Math.max(0, Math.min(count - 1, i));
    el.scrollTo({ left: next * el.clientWidth, behavior: "smooth" });
  };
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const onScroll = () => setActive(Math.round(el.scrollLeft / el.clientWidth));
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement | null)?.closest("input, textarea")) return;
      if (e.key === "ArrowRight") go(active + 1);
      if (e.key === "ArrowLeft") go(active - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });
  const arrow = "grid h-10 w-10 place-items-center rounded-full border border-border bg-card shadow-card transition hover:bg-secondary disabled:opacity-30";
  return (
    <div className="space-y-4" role="region" aria-roledescription="karrusel" aria-label="Designforslag">
      <div className="flex items-center justify-between gap-3">
        <div className="flex gap-1 rounded-full bg-secondary p-1" role="tablist">
          {Array.from({ length: count }, (_, i) => (
            <button key={i} type="button" role="tab" aria-selected={active === i} aria-label={`Forslag ${i + 1}`} onClick={() => go(i)} className={`whitespace-nowrap rounded-full px-3 py-1.5 text-[13px] font-semibold transition sm:px-4 sm:text-sm ${active === i ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>
              <span className="hidden sm:inline">Forslag </span>{i + 1}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <button type="button" className={arrow} onClick={() => go(active - 1)} disabled={active === 0} aria-label="Forrige forslag"><ArrowLeft className="h-4 w-4" /></button>
          <button type="button" className={arrow} onClick={() => go(active + 1)} disabled={active === count - 1} aria-label="Næste forslag"><ArrowRight className="h-4 w-4" /></button>
        </div>
      </div>
      <div ref={track} className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {(Array.isArray(children) ? children : [children]).map((child, i) => (
          <div key={i} className="w-full shrink-0 snap-center px-0.5" aria-hidden={active !== i}>{child}</div>
        ))}
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      {children}
    </div>
  );
}
function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} className={`rounded-full border px-3.5 py-1.5 text-sm transition ${on ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:border-foreground/30"}`}>
      {children}
    </button>
  );
}
