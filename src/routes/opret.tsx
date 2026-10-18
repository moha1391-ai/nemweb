import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, Check, Loader2 } from "lucide-react";
import { Logo } from "@/components/marketing-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { GOALS, INDUSTRIES, PAGE_OPTIONS, WIZARD_KEY, buildSite, recommendPages, saveSite, templateFor, type WizardData } from "@/lib/site";

export const Route = createFileRoute("/opret")({
  head: () => ({
    meta: [
      { title: "Opret din hjemmeside – Websmed" },
      { name: "description", content: "Svar på få spørgsmål, og få en færdig hjemmeside til din virksomhed." },
      { property: "og:title", content: "Opret din hjemmeside – Websmed" },
      { property: "og:description", content: "Få en færdig hjemmeside på få minutter." },
    ],
  }),
  component: Wizard,
});

const STEPS = ["Virksomhed", "Mål", "Udtryk", "Sider", "Byg"];

const EMPTY: WizardData = {
  business: { name: "", industry: "elektriker", description: "", location: "", phone: "", email: "", website: "" },
  goals: ["Få flere henvendelser"],
  style: "auto",
  primary: "",
  audience: "",
  pages: [],
};

const STYLES: { id: WizardData["style"]; label: string; sample: string }[] = [
  { id: "auto", label: "Anbefalet for branchen", sample: "font-display" },
  { id: "grotesk", label: "Moderne", sample: "font-display" },
  { id: "serif", label: "Elegant", sample: "[font-family:Fraunces]" },
  { id: "rounded", label: "Venlig", sample: "[font-family:Nunito]" },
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
      if (saved.data) setD({ ...EMPTY, ...saved.data, business: { ...EMPTY.business, ...saved.data.business } });
      if (typeof saved.step === "number" && saved.step < 4) setStep(saved.step);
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
      <div className="container-page max-w-2xl pb-20 pt-6">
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
              <Field label="Branche">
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
              <Field label="Stil">
                <div className="grid gap-3 sm:grid-cols-4">
                  {STYLES.map((s) => (
                    <button key={s.id} onClick={() => setD((p) => ({ ...p, style: s.id }))} className={`rounded-xl border p-4 text-left transition ${d.style === s.id ? "border-primary bg-primary/5" : "border-border bg-card"}`}>
                      <div className={`text-2xl font-bold ${s.sample}`}>Aa</div>
                      <div className="mt-1 text-xs text-muted-foreground">{s.label}</div>
                    </button>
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
          {step === 4 && <Generate data={d} onDone={(id) => { localStorage.removeItem(WIZARD_KEY); nav({ to: "/editor/$siteId", params: { siteId: id } }); }} />}
        </div>

        {err && <p className="mt-6 rounded-lg bg-destructive/10 px-4 py-3 text-sm text-destructive">{err}</p>}

        {step < 4 && (
          <div className="mt-10 flex justify-between">
            <Button variant="ghost" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0}><ArrowLeft className="h-4 w-4" /> Tilbage</Button>
            <Button size="lg" onClick={next}>{step === 3 ? "Byg min hjemmeside" : "Næste"} <ArrowRight className="h-4 w-4" /></Button>
          </div>
        )}
      </div>
    </div>
  );
}

function Generate({ data, onDone }: { data: WizardData; onDone: (id: string) => void }) {
  const tasks = ["Vælger layout ud fra branche", "Skriver tekster til forsiden", "Sætter farver og typografi", "Opbygger sider og navigation", "Tilføjer SEO-titel og beskrivelse", "Gemmer din hjemmeside"];
  const [done, setDone] = useState(0);
  useEffect(() => {
    // Each status reflects a real step in assembling the site; the short pause keeps it readable.
    let i = 0;
    const site = buildSite(data);
    const t = setInterval(() => {
      i++;
      setDone(i);
      if (i === tasks.length) {
        clearInterval(t);
        saveSite(site);
        setTimeout(() => onDone(site.id), 400);
      }
    }, 450);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div className="space-y-6">
      <h1 className="text-4xl font-bold">Vi bygger {data.business.name}</h1>
      <ul className="space-y-3">
        {tasks.map((t, i) => (
          <li key={t} className={`flex items-center gap-3 text-sm transition ${i <= done ? "opacity-100" : "opacity-40"}`}>
            {i < done ? <Check className="h-4 w-4 text-primary" /> : i === done ? <Loader2 className="h-4 w-4 animate-spin text-primary" /> : <span className="h-4 w-4 rounded-full border border-border" />}
            {t}
          </li>
        ))}
      </ul>
      <p className="rounded-lg bg-secondary px-4 py-3 text-xs text-muted-foreground">Demo: indholdet sammensættes ud fra branchespecifikke skabeloner. Ægte AI-skrevne tekster kobles på i næste fase.</p>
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
