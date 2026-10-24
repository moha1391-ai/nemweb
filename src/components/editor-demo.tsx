import { useEffect, useMemo, useState } from "react";
import { CircleCheck, LayoutTemplate, MousePointer2, Palette, Type } from "lucide-react";
import { ScaledPreview } from "@/components/scaled-preview";
import { SiteRenderer } from "@/components/site-renderer";
import { HERO_THUMBS } from "@/components/editor/layout-thumbs";
import { NEUTRAL_PERSONA } from "@/lib/design/persona";
import { presetById, presetDesign } from "@/lib/design/presets";
import { designInput, type Site } from "@/lib/site";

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
// Three of the named designs customers pick from (Design in the editor); the middle one is chosen.
const DESIGNS = ["nola", "aura", "nira"].map((id) => presetById(id)!);
const TYPED = "Velkommen hos os";

export function EditorDemo({ site }: { site: Site }) {
  const [step, setStep] = useState(0);
  // In the colour and design steps, the choice is "clicked" a moment after the panel opens.
  const [picked, setPicked] = useState(false);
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
  useEffect(() => {
    setPicked(still);
    if (step === 0 || still) return;
    const t = setTimeout(() => setPicked(true), 900);
    return () => clearTimeout(t);
  }, [step, still]);
  // The designs as they would look for this business (as in the editor's Design panel).
  const designs = useMemo(() => {
    const input = designInput({ business: site.business, persona: NEUTRAL_PERSONA, mode: "any", primary: "" });
    return DESIGNS.map((p) => presetDesign(p, input, site.theme.seed).design);
  }, [site]);
  // The text is typed one letter at a time.
  useEffect(() => {
    if (step !== 0 || still) return;
    setTyped(0);
    const t = setInterval(() => setTyped((n) => (n >= TYPED.length ? n : n + 1)), 90);
    return () => clearInterval(t);
  }, [step, still]);

  const shown = useMemo<Site>(() => {
    const heading = step === 0 ? TYPED.slice(0, typed) || " " : TYPED;
    const coloured = (step === 1 && picked) || step === 2;
    const [primary, accent2] = coloured ? COLORS[1]! : [site.theme.primary, site.theme.accent2];
    // The new design keeps the colours just chosen, as the editor does.
    const theme = step === 2 && picked ? { ...designs[1]!, primary, accent2 } : { ...site.theme, primary, accent2 };
    return { ...site, theme, sections: site.sections.map((s) => (s.type === "hero" ? { ...s, heading } : s)) };
  }, [site, step, typed, picked, designs]);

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
                    <span key={a} className={`relative aspect-square rounded-full border-2 transition ${i === 1 && picked ? "scale-110 border-foreground" : "border-transparent"}`} style={{ background: `linear-gradient(135deg, ${a} 50%, ${b} 50%)` }}>
                      {i === 1 && <Pointer show={!picked} />}
                    </span>
                  ))}
                </div>
              ) : (
                <div className="mt-2 space-y-2">
                  {DESIGNS.map((p, i) => {
                    const on = i === 1 && picked;
                    const d = designs[i]!;
                    return (
                      <div key={p.id} className={`relative rounded-xl border p-1.5 transition ${on ? "border-primary bg-primary/10 ring-2 ring-primary/20" : "border-border"}`}>
                        <div className="rounded-lg bg-secondary" style={{ color: d.primary }}>{HERO_THUMBS[d.heroLayout]}</div>
                        <div className="mt-1 flex items-center justify-between px-0.5 text-[10px] font-semibold">
                          {p.name}
                          <span className="flex -space-x-1">{[d.primary, d.accent2].map((c) => <span key={c} className="h-2.5 w-2.5 rounded-full border border-card" style={{ background: c }} />)}</span>
                        </div>
                        {i === 1 && <Pointer show={!picked} />}
                      </div>
                    );
                  })}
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

// The mouse about to click an option.
function Pointer({ show }: { show: boolean }) {
  return (
    <MousePointer2 className={`absolute -bottom-2 -right-1 h-5 w-5 fill-foreground text-card drop-shadow transition-opacity duration-300 ${show ? "opacity-100" : "opacity-0"}`} />
  );
}
