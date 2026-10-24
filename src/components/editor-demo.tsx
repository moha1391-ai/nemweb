import { useEffect, useMemo, useState } from "react";
import { CircleCheck, LayoutTemplate, MousePointer2, Palette, Type } from "lucide-react";
import { ScaledPreview } from "@/components/scaled-preview";
import { SiteRenderer } from "@/components/site-renderer";
import type { HeroLayout } from "@/lib/design/dna";
import type { Site } from "@/lib/site";

/*
 * A small moving picture of the customers' editor for NemWeb's front page: a text is typed
 * right on the page, then the colours change, then the design. Made with the real renderer and
 * a real example site, so it shows what the editor really does. Still for reduced motion.
 */
const STEPS = [
  { id: "text", label: "Ret en tekst", icon: Type },
  { id: "colors", label: "Skift farver", icon: Palette },
  { id: "design", label: "Nyt design", icon: LayoutTemplate },
] as const;
const COLORS: [string, string][] = [["#0f766e", "#f59e0b"], ["#7c3aed", "#f472b6"], ["#1d4ed8", "#38bdf8"]];
const LAYOUTS: HeroLayout[] = ["centered", "split", "full"];
const TYPED = "Velkommen hos os";

export function EditorDemo({ site }: { site: Site }) {
  const [step, setStep] = useState(0);
  const [typed, setTyped] = useState(TYPED.length);
  const [still, setStill] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setStill(mq.matches);
  }, []);
  // Each step for a few seconds, round and round.
  useEffect(() => {
    if (still) return;
    const t = setTimeout(() => setStep((s) => (s + 1) % STEPS.length), step === 0 ? 4200 : 3200);
    return () => clearTimeout(t);
  }, [step, still]);
  // The text is typed one letter at a time.
  useEffect(() => {
    if (step !== 0 || still) return;
    setTyped(0);
    const t = setInterval(() => setTyped((n) => (n >= TYPED.length ? n : n + 1)), 90);
    return () => clearInterval(t);
  }, [step, still]);

  const shown = useMemo<Site>(() => {
    const heading = step === 0 ? TYPED.slice(0, typed) || " " : TYPED;
    const [primary, accent2] = step >= 1 ? COLORS[1]! : [site.theme.primary, site.theme.accent2];
    const heroLayout = step === 2 ? LAYOUTS.find((l) => l !== site.theme.heroLayout) ?? site.theme.heroLayout : site.theme.heroLayout;
    return { ...site, theme: { ...site.theme, primary, accent2, heroLayout }, sections: site.sections.map((s) => (s.type === "hero" ? { ...s, heading } : s)) };
  }, [site, step, typed]);

  const current = STEPS[step]!;
  return (
    <div>
      <div className="surface-light overflow-hidden rounded-[22px] border border-border bg-card shadow-float" aria-hidden="true">
        {/* The editor's top bar and tasks, as in the real one. */}
        <div className="flex items-center gap-2 border-b border-border px-4 py-2.5 text-[12px]">
          <span className="flex gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" /><span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" /><span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" /></span>
          <span className="ml-2 rounded-lg border border-border px-2 py-0.5 font-semibold">Forside</span>
          <span className="ml-auto flex items-center gap-1 font-medium text-primary"><CircleCheck className="h-3.5 w-3.5" /> Gemmes automatisk</span>
        </div>
        <div className="flex gap-1.5 border-b border-border px-4 py-2 text-[11px] font-semibold">
          {[["Design", "design"], ["Farver", "colors"], ["Afsnit", "text"]].map(([l, id]) => (
            <span key={id} className={`rounded-lg border px-2 py-1 transition ${current.id === id ? "border-primary bg-primary/10" : "border-border"}`}>{l}</span>
          ))}
        </div>
        <div className="relative">
          <ScaledPreview height={720}><SiteRenderer site={shown} /></ScaledPreview>
          {/* What is happening: a cursor on the text, or the panel with colours or designs. */}
          {current.id === "text" && (
            <span className="absolute left-[30%] top-[38%] flex items-center gap-1 rounded-full bg-foreground px-2.5 py-1 text-[11px] font-semibold text-background shadow-card">
              <MousePointer2 className="h-3.5 w-3.5" /> Klik og skriv
            </span>
          )}
          {current.id !== "text" && (
            <div className="absolute inset-y-3 right-3 w-[34%] rounded-2xl border border-border bg-card p-3 shadow-float animate-in slide-in-from-right-4">
              <p className="text-[11px] font-semibold">{current.id === "colors" ? "Farver" : "Design"}</p>
              {current.id === "colors" ? (
                <div className="mt-2 grid grid-cols-3 gap-1.5">
                  {COLORS.map(([a, b], i) => (
                    <span key={a} className={`aspect-square rounded-full border-2 ${i === 1 ? "border-foreground" : "border-transparent"}`} style={{ background: `linear-gradient(135deg, ${a} 50%, ${b} 50%)` }} />
                  ))}
                </div>
              ) : (
                <div className="mt-2 space-y-1.5">
                  {LAYOUTS.map((l, i) => (
                    <span key={l} className={`block h-8 rounded-lg border ${i === 1 ? "border-primary bg-primary/10" : "border-border bg-secondary"}`} />
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
      <div className="mt-4 flex flex-wrap justify-center gap-2">
        {STEPS.map((s, i) => (
          <button key={s.id} type="button" onClick={() => setStep(i)} aria-pressed={step === i} className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[13px] font-semibold transition ${step === i ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-muted-foreground hover:text-foreground"}`}>
            <s.icon className="h-3.5 w-3.5" /> {i + 1}. {s.label}
          </button>
        ))}
      </div>
    </div>
  );
}
