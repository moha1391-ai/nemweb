import { Suspense, useMemo, useState } from "react";
import { ChevronDown, Shuffle } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Site } from "@/lib/site";
import { DIVIDER_LABELS, ELEVATION_LABELS, NAV_LABELS, type Divider, SHAPE_RADIUS, type NavLayout, pickDiverseDesigns, shapeOf, type Design, type DesignInput, type Shape } from "@/lib/design/dna";
import { FONTS, googleFontsHref, type FontId } from "@/lib/design/fonts";
import { PALETTES, buildPalette, type PaletteId } from "@/lib/design/palette";
import { ART_STYLES, artDataUri, type ArtStyle } from "@/lib/design/art";
import { hexToOklch } from "@/lib/design/color";
import { createRng } from "@/lib/design/random";

type Update = (fn: (s: Site) => Site) => void;

const SWATCHES = ["#1f4fd1", "#2f8f6b", "#c2372f", "#d4651c", "#7c3aed", "#0f766e", "#b5615a", "#111111"];
const SHAPES: { id: Shape; label: string }[] = [
  { id: "sharp", label: "Skarpe" },
  { id: "soft", label: "Bløde" },
  { id: "round", label: "Runde" },
  { id: "pill", label: "Piller" },
];

// Loads a font pair for a preview without making the panel wait for it.
function FontCss({ id }: { id: FontId }) {
  return (
    <Suspense fallback={null}>
      <link rel="stylesheet" href={googleFontsHref(id)} precedence="default" />
    </Suspense>
  );
}

function Group({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="space-y-2.5">
      <div>
        <h3 className="text-sm font-semibold">{title}</h3>
        {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      </div>
      {children}
    </section>
  );
}

function StyleCard({ d, active, onClick }: { d: Design; active: boolean; onClick: () => void }) {
  const f = FONTS[d.font];
  return (
    <button type="button" onClick={onClick} aria-pressed={active} className={`overflow-hidden rounded-xl border text-left transition ${active ? "border-primary ring-2 ring-primary/30" : "border-border hover:border-foreground/30"}`}>
      <FontCss id={d.font} />
      <div className="flex h-16 items-end justify-between p-2.5" style={{ background: d.background, color: d.foreground }}>
        <span style={{ fontFamily: `"${f.head}"`, fontWeight: 700, fontSize: 22, lineHeight: 1, textTransform: d.headCase === "upper" ? "uppercase" : "none" }}>Aa</span>
        <span className="flex gap-1">
          {[d.primary, d.accent2, d.surface].map((c, i) => <span key={i} className="h-3.5 w-3.5 rounded-full border border-black/10" style={{ background: c }} />)}
        </span>
      </div>
      <div className="truncate bg-card px-2.5 py-1.5 text-[11px] font-medium">{PALETTES[d.palette].label} · {f.label.split(" / ")[0]}</div>
    </button>
  );
}

export function DesignPanel({ site, update, input, others }: { site: Site; update: Update; input: DesignInput; others: Design[] }) {
  const t = site.theme;
  const [round, setRound] = useState(0);
  const [more, setMore] = useState(false);
  // Six finished looks to start from, chosen to differ from each other and from the site's siblings.
  const styles = useMemo(
    () => pickDiverseDesigns(input, { count: 6, seed: `${t.seed}|styles|${round}`, existing: [t, ...others], candidates: 36 }).map((c) => c.design),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [round, input.industry],
  );
  const setTheme = (patch: Partial<Design>) => update((s) => ({ ...s, theme: { ...s.theme, ...patch } }));
  const hue = hexToOklch(t.primary) ?? { l: 0.6, c: 0.14, h: 250 };
  const palette = (id: PaletteId) => ({ ...buildPalette(id, { h: hue.h, c: Math.max(0.1, hue.c) }, createRng(`${t.seed}|${id}`)), palette: id });
  const palettes = useMemo(() => (Object.keys(PALETTES) as PaletteId[]).map((id) => ({ id, p: palette(id) })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [t.primary, t.seed]);

  return (
    <div className="space-y-7">
      <Group title="Færdige stile" hint="Hver stil skifter skrift, farver og former på én gang. Teksterne bliver.">
        <div className="grid grid-cols-2 gap-2">
          {styles.map((d) => (
            <StyleCard key={d.seed} d={d} active={false} onClick={() => update((s) => ({ ...s, theme: { ...d, heroLayout: s.theme.heroLayout, servicesLayout: s.theme.servicesLayout, reviewsLayout: s.theme.reviewsLayout } }))} />
          ))}
        </div>
        <Button variant="outline" size="sm" className="w-full" onClick={() => setRound((r) => r + 1)}><Shuffle className="h-3.5 w-3.5" /> Vis andre stile</Button>
      </Group>

      <Group title="Farvestil">
        <div className="grid grid-cols-3 gap-2">
          {palettes.map(({ id, p }) => (
            <button key={id} type="button" onClick={() => setTheme(p)} aria-pressed={t.palette === id} className={`overflow-hidden rounded-lg border text-left ${t.palette === id ? "border-primary ring-2 ring-primary/30" : "border-border hover:border-foreground/30"}`}>
              <div className="flex h-9 items-center gap-1 px-2" style={{ background: p.background }}>
                <span className="h-4 w-4 rounded-full" style={{ background: p.primary }} />
                <span className="h-4 w-4 rounded-full" style={{ background: p.accent2 }} />
                <span className="ml-auto h-1.5 w-5 rounded-full" style={{ background: p.foreground, opacity: 0.7 }} />
              </div>
              <div className="truncate bg-card px-2 py-1 text-[11px] font-medium">{PALETTES[id].label}</div>
            </button>
          ))}
        </div>
      </Group>

      <Group title="Hovedfarve" hint="Bruges på knapper og fremhævninger. Vælg jeres egen brandfarve.">
        <div className="flex flex-wrap items-center gap-2">
          {SWATCHES.map((c) => (
            <button key={c} type="button" aria-label={`Brug farven ${c}`} onClick={() => setTheme({ primary: c })} className={`h-8 w-8 rounded-full border-2 ${t.primary.toLowerCase() === c ? "border-foreground" : "border-transparent"}`} style={{ background: c }} />
          ))}
          <label className="relative grid h-8 w-8 cursor-pointer place-items-center overflow-hidden rounded-full border border-border text-xs" title="Vælg en anden farve">
            <span aria-hidden="true">+</span>
            <input type="color" value={t.primary} onChange={(e) => setTheme({ primary: e.target.value })} className="absolute inset-0 cursor-pointer opacity-0" aria-label="Vælg en anden farve" />
          </label>
        </div>
      </Group>

      <Group title="Skrifttype">
        <div className="grid grid-cols-2 gap-2">
          {(Object.keys(FONTS) as FontId[]).map((id) => {
            const f = FONTS[id];
            return (
              <button key={id} type="button" onClick={() => setTheme({ font: id })} aria-pressed={t.font === id} className={`rounded-lg border px-2.5 py-2 text-left ${t.font === id ? "border-primary ring-2 ring-primary/30" : "border-border hover:border-foreground/30"}`}>
                <FontCss id={id} />
                <div className="truncate text-lg leading-tight" style={{ fontFamily: `"${f.head}"`, fontWeight: 700 }}>Overskrift</div>
                <div className="truncate text-[11px] text-muted-foreground" style={{ fontFamily: `"${f.body}"` }}>{f.label}</div>
              </button>
            );
          })}
        </div>
      </Group>

      <Group title="Former" hint="Hjørner på knapper, billeder og kort.">
        <div className="grid grid-cols-4 gap-2">
          {SHAPES.map((sh) => (
            <button key={sh.id} type="button" onClick={() => setTheme({ radius: SHAPE_RADIUS[sh.id] })} aria-pressed={shapeOf(t.radius) === sh.id} className={`flex flex-col items-center gap-1.5 rounded-lg border p-2 text-[11px] font-medium ${shapeOf(t.radius) === sh.id ? "border-primary ring-2 ring-primary/30" : "border-border hover:border-foreground/30"}`}>
              <span className="h-6 w-9 border-2 border-foreground/70" style={{ borderRadius: Math.min(SHAPE_RADIUS[sh.id], 14) }} />
              {sh.label}
            </button>
          ))}
        </div>
      </Group>

      <Group title="Menu" hint="Topmenuen på computer. På mobil er der altid en menuknap og en Ring/Kontakt-bjælke.">
        <div className="grid grid-cols-2 gap-2">
          {(Object.keys(NAV_LABELS) as NavLayout[]).map((n) => {
            const on = (t.navLayout ?? "bar") === n;
            return (
              <button key={n} type="button" onClick={() => setTheme({ navLayout: n })} aria-pressed={on} className={`flex flex-col gap-1.5 rounded-lg border p-2 text-left text-[11px] font-medium ${on ? "border-primary ring-2 ring-primary/30" : "border-border hover:border-foreground/30"}`}>
                <NavThumb layout={n} />
                {NAV_LABELS[n]}
              </button>
            );
          })}
        </div>
      </Group>

      <Group title="Overgange" hint="Hvor farvede sektioner møder sektionen over dem.">
        <div className="grid grid-cols-3 gap-2">
          {(Object.keys(DIVIDER_LABELS) as Divider[]).map((d) => {
            const on = (t.divider ?? "none") === d;
            return (
              <button key={d} type="button" onClick={() => setTheme({ divider: d })} aria-pressed={on} className={`flex flex-col items-center gap-1.5 rounded-lg border p-2 text-[11px] font-medium ${on ? "border-primary ring-2 ring-primary/30" : "border-border hover:border-foreground/30"}`}>
                <svg viewBox="0 0 1440 80" preserveAspectRatio="none" className="h-5 w-full text-foreground/60" aria-hidden="true">
                  <path d={d === "wave" ? "M0,46 C240,86 480,6 720,38 C960,70 1200,22 1440,42 L1440,80 L0,80 Z" : d === "curve" ? "M0,80 Q720,-6 1440,80 Z" : "M0,40 L1440,40 L1440,80 L0,80 Z"} fill="currentColor" />
                </svg>
                {DIVIDER_LABELS[d]}
              </button>
            );
          })}
        </div>
      </Group>

      <Group title="Grafik" hint="Bruges, hvor I ikke har uploadet egne billeder.">
        <div className="grid grid-cols-3 gap-2">
          {(Object.keys(ART_STYLES) as ArtStyle[]).map((a) => (
            <button key={a} type="button" onClick={() => setTheme({ art: a })} aria-pressed={t.art === a} className={`overflow-hidden rounded-lg border text-left ${t.art === a ? "border-primary ring-2 ring-primary/30" : "border-border hover:border-foreground/30"}`}>
              <img src={artDataUri(a, t, `${t.seed}|thumb`, 160, 90)} alt="" className="aspect-video w-full object-cover" />
              <div className="truncate px-1.5 py-1 text-[11px] font-medium">{ART_STYLES[a]}</div>
            </button>
          ))}
        </div>
      </Group>

      <div>
        <button type="button" onClick={() => setMore((m) => !m)} className="flex w-full items-center justify-between text-sm font-semibold" aria-expanded={more}>
          Flere indstillinger <ChevronDown className={`h-4 w-4 transition ${more ? "rotate-180" : ""}`} />
        </button>
        {more && (
          <div className="mt-3 space-y-4">
            <Seg label="Luft mellem sektioner" value={t.density} options={{ airy: "Luftig", balanced: "Normal", compact: "Tæt" }} onChange={(v) => setTheme({ density: v })} />
            <Seg label="Overskrifter" value={t.headCase} options={{ normal: "Normal", upper: "VERSALER" }} onChange={(v) => setTheme({ headCase: v })} />
            <Seg label="Kort" value={t.elevation} options={ELEVATION_LABELS} onChange={(v) => setTheme({ elevation: v })} />
            <div className="space-y-2">
              <div className="text-xs font-semibold text-muted-foreground">Enkelte farver</div>
              {([["background", "Baggrund"], ["foreground", "Tekst"], ["surface", "Flader"], ["accent2", "Sekundær"]] as const).map(([k, l]) => (
                <label key={k} className="flex items-center justify-between text-sm">
                  {l}
                  <input type="color" value={t[k]} onChange={(e) => setTheme({ [k]: e.target.value })} className="h-7 w-11 cursor-pointer rounded" />
                </label>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function Seg<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: Record<T, string>; onChange: (v: T) => void }) {
  return (
    <div className="space-y-1.5">
      <div className="text-xs font-semibold text-muted-foreground">{label}</div>
      <div className="flex rounded-lg bg-secondary p-0.5">
        {(Object.entries(options) as [T, string][]).map(([k, l]) => (
          <button key={k} type="button" onClick={() => onChange(k)} aria-pressed={value === k} className={`flex-1 rounded-md px-2 py-1.5 text-xs font-medium ${value === k ? "bg-card shadow-sm" : "text-muted-foreground"}`}>{l}</button>
        ))}
      </div>
    </div>
  );
}

// A tiny drawing of each menu variant: bars for links, a dot for the logo.
function NavThumb({ layout }: { layout: NavLayout }) {
  const bar = "h-1 w-3 rounded-full bg-foreground/40";
  const logo = "h-1.5 w-4 rounded-full bg-foreground/80";
  return (
    <span className="flex h-9 flex-col justify-start gap-1 rounded-md bg-secondary p-1.5">
      {layout === "topbar" && <span className="h-1.5 w-full rounded-sm bg-foreground/70" />}
      <span className={`flex items-center justify-between gap-1 ${layout === "floating" ? "rounded-full border border-foreground/30 bg-card px-1.5 py-1" : "py-0.5"}`}>
        {layout === "centered" ? (
          <><span className="flex gap-0.5"><span className={bar} /><span className={bar} /></span><span className={logo} /><span className="flex gap-0.5"><span className={bar} /><span className={bar} /></span></>
        ) : (
          <><span className={logo} /><span className="flex gap-0.5"><span className={bar} /><span className={bar} /><span className={bar} /></span><span className="h-1.5 w-3 rounded-full bg-primary" /></>
        )}
      </span>
    </span>
  );
}
