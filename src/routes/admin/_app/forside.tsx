import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp, ChevronDown, ExternalLink, Eye, EyeOff, Monitor, Plus, RotateCcw, Smartphone, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { adminGetSettings, adminUpdateSetting } from "@/functions/admin";
import { DEFAULT_HOME, FACT_ICONS, HOME_SECTION_LABELS, PREVIEW_DRAFT, PREVIEW_READY, PREVIEW_SCROLL, withHomeDefaults, type HomeContent, type HomeSectionId } from "@/lib/home-content";

// Admin → Forside: the NemWeb front page's texts, order and sections, with a live preview.
export const Route = createFileRoute("/admin/_app/forside")({
  loader: async () => withHomeDefaults((await adminGetSettings()).values["content.home"]),
  head: () => ({ meta: [{ title: "Forside – NemWeb admin" }] }),
  component: HomeEditor,
});

type Key = "hero" | HomeSectionId | "seo";
const ICON_LABELS: Record<(typeof FACT_ICONS)[number], string> = { palette: "Palet", layers: "Lag", dices: "Terninger", image: "Billede", shield: "Skjold", phone: "Mobil", zap: "Lyn", clock: "Ur", heart: "Hjerte", star: "Stjerne", search: "Søg", sparkles: "Gnister" };

function HomeEditor() {
  const saved = Route.useLoaderData();
  const router = useRouter();
  const [c, setC] = useState<HomeContent>(saved);
  const [open, setOpen] = useState<Key | null>("hero");
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const [busy, setBusy] = useState(false);
  const frame = useRef<HTMLIFrameElement>(null);
  const dirty = JSON.stringify(c) !== JSON.stringify(saved);

  // The preview frame shows the real front page; it asks for the draft when it has loaded.
  const send = (msg: object) => frame.current?.contentWindow?.postMessage(msg, window.location.origin);
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin === window.location.origin && e.source === frame.current?.contentWindow && (e.data as { type?: string })?.type === PREVIEW_READY) send({ type: PREVIEW_DRAFT, content: c });
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  });
  useEffect(() => {
    const t = setTimeout(() => send({ type: PREVIEW_DRAFT, content: c }), 120);
    return () => clearTimeout(t);
  }, [c]);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const toggleOpen = (k: Key) => {
    setOpen(open === k ? null : k);
    if (open !== k && k !== "seo") send({ type: PREVIEW_SCROLL, section: k });
  };
  const set = <K extends keyof HomeContent>(k: K, v: Partial<HomeContent[K]>) => setC((x) => ({ ...x, [k]: { ...(x[k] as object), ...v } }));
  const move = (id: HomeSectionId, dir: -1 | 1) =>
    setC((x) => {
      const o = [...x.order];
      const i = o.indexOf(id);
      const j = i + dir;
      if (j < 0 || j >= o.length) return x;
      [o[i], o[j]] = [o[j]!, o[i]!];
      return { ...x, order: o };
    });
  const toggleHidden = (id: HomeSectionId) => setC((x) => ({ ...x, hidden: x.hidden.includes(id) ? x.hidden.filter((h) => h !== id) : [...x.hidden, id] }));

  const save = async () => {
    setBusy(true);
    const res = await adminUpdateSetting({ data: { key: "content.home", value: c } }).catch(() => ({ ok: false as const, error: "Forsiden kunne ikke gemmes." }));
    setBusy(false);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success("Forsiden er gemt og vises nu for alle.");
    await router.invalidate();
  };

  const fields: Record<Key, ReactNode> = {
    hero: (
      <>
        <Two value={c.hero} onChange={(v) => set("hero", v)} label="Overskrift" />
        <Lines label="Punkter" value={c.hero.bullets} max={5} onChange={(bullets) => set("hero", { bullets })} placeholder="Fx Ingen binding" />
        <div className="space-y-3 rounded-xl bg-secondary/60 p-3">
          <div className="text-[13px] font-semibold">Startformularen</div>
          <F label="Lille mærke"><Input value={c.hero.formTag} onChange={(e) => set("hero", { formTag: e.target.value })} /></F>
          <Two value={{ title: c.hero.formTitle, highlight: c.hero.formHighlight }} onChange={(v) => set("hero", { ...(v.title !== undefined ? { formTitle: v.title } : {}), ...(v.highlight !== undefined ? { formHighlight: v.highlight } : {}) })} label="Overskrift" />
          <F label="Spørgsmål"><Input value={c.hero.formLabel} onChange={(e) => set("hero", { formLabel: e.target.value })} /></F>
          <F label="Knap"><Input value={c.hero.formButton} onChange={(e) => set("hero", { formButton: e.target.value })} /></F>
          <F label="To små trin under formularen">
            <Input value={c.hero.formSteps[0] ?? ""} onChange={(e) => set("hero", { formSteps: [e.target.value, c.hero.formSteps[1] ?? ""] })} />
            <Input value={c.hero.formSteps[1] ?? ""} onChange={(e) => set("hero", { formSteps: [c.hero.formSteps[0] ?? "", e.target.value] })} className="mt-2" />
          </F>
          <label className="flex items-center justify-between text-[14px]">Vis "fra"-prisen (laveste plan) <Switch checked={c.hero.showPrice} onCheckedChange={(showPrice) => set("hero", { showPrice })} /></label>
        </div>
      </>
    ),
    examples: (
      <>
        <F label="Lille mærke"><Input value={c.examples.tag} onChange={(e) => set("examples", { tag: e.target.value })} /></F>
        <Two value={c.examples} onChange={(v) => set("examples", v)} label="Overskrift" />
        <F label="Tekst"><Textarea rows={3} value={c.examples.text} onChange={(e) => set("examples", { text: e.target.value })} /></F>
        <p className="text-[12px] text-muted-foreground">Eksempelsiderne laves af designmotoren og følger branchebillederne under Skabeloner.</p>
      </>
    ),
    facts: (
      <>
        <F label="Lille mærke"><Input value={c.facts.tag} onChange={(e) => set("facts", { tag: e.target.value })} /></F>
        <F label="Overskrift"><Input value={c.facts.title} onChange={(e) => set("facts", { title: e.target.value })} /></F>
        <Items
          items={c.facts.items}
          max={9}
          onChange={(items) => set("facts", { items })}
          fresh={{ icon: "sparkles" as const, title: "", text: "" }}
          addLabel="Tilføj fakta"
          render={(it, up) => (
            <>
              <div className="flex gap-2">
                <select value={it.icon} onChange={(e) => up({ icon: e.target.value as typeof it.icon })} className="h-9 rounded-md border border-input bg-background px-2 text-[13px]" aria-label="Ikon">
                  {FACT_ICONS.map((i) => <option key={i} value={i}>{ICON_LABELS[i]}</option>)}
                </select>
                <Input value={it.title} onChange={(e) => up({ title: e.target.value })} placeholder="Titel" />
              </div>
              <Textarea rows={2} value={it.text} onChange={(e) => up({ text: e.target.value })} placeholder="Tekst" />
            </>
          )}
        />
      </>
    ),
    pricing: (
      <>
        <F label="Lille mærke"><Input value={c.pricing.tag} onChange={(e) => set("pricing", { tag: e.target.value })} /></F>
        <Two value={c.pricing} onChange={(v) => set("pricing", v)} label="Overskrift" />
        <p className="text-[12px] text-muted-foreground">Planer og priser rettes under Indstillinger → Planer.</p>
      </>
    ),
    compare: (
      <>
        <F label="Overskrift"><Input value={c.compare.title} onChange={(e) => set("compare", { title: e.target.value })} /></F>
        {(["ours", "theirs"] as const).map((side) => (
          <div key={side} className="space-y-2 rounded-xl bg-secondary/60 p-3">
            <F label={side === "ours" ? "Vores kolonne" : "Den anden kolonne"}><Input value={c.compare[side].title} onChange={(e) => set("compare", { [side]: { ...c.compare[side], title: e.target.value } })} /></F>
            <Items
              items={c.compare[side].rows}
              max={8}
              onChange={(rows) => set("compare", { [side]: { ...c.compare[side], rows } })}
              fresh={["", ""] as [string, string]}
              addLabel="Tilføj række"
              render={(row, up) => (
                <div className="grid grid-cols-2 gap-2">
                  <Input value={row[0]} onChange={(e) => up([e.target.value, row[1]])} placeholder="Fx Opstartspris" />
                  <Input value={row[1]} onChange={(e) => up([row[0], e.target.value])} placeholder="Fx 0,-" />
                </div>
              )}
            />
          </div>
        ))}
        <F label="Note under"><Input value={c.compare.note} onChange={(e) => set("compare", { note: e.target.value })} /></F>
      </>
    ),
    faq: (
      <>
        <F label="Lille mærke"><Input value={c.faq.tag} onChange={(e) => set("faq", { tag: e.target.value })} /></F>
        <Two value={c.faq} onChange={(v) => set("faq", v)} label="Overskrift" />
        <F label="Tekst"><Textarea rows={2} value={c.faq.text} onChange={(e) => set("faq", { text: e.target.value })} /></F>
        <Items
          items={c.faq.items}
          max={12}
          onChange={(items) => set("faq", { items })}
          fresh={{ q: "", a: "" }}
          addLabel="Tilføj spørgsmål"
          render={(it, up) => (
            <>
              <Input value={it.q} onChange={(e) => up({ q: e.target.value })} placeholder="Spørgsmål" />
              <Textarea rows={3} value={it.a} onChange={(e) => up({ a: e.target.value })} placeholder="Svar" />
            </>
          )}
        />
      </>
    ),
    cta: (
      <>
        <Two value={c.cta} onChange={(v) => set("cta", v)} label="Overskrift" />
        <F label="Tekst"><Input value={c.cta.text} onChange={(e) => set("cta", { text: e.target.value })} /></F>
        <F label="Knap"><Input value={c.cta.button} onChange={(e) => set("cta", { button: e.target.value })} /></F>
      </>
    ),
    seo: (
      <>
        <F label="Titel i Google"><Input value={c.seo.title} onChange={(e) => set("seo", { title: e.target.value })} /><Count n={c.seo.title.length} max={60} /></F>
        <F label="Beskrivelse i Google"><Textarea rows={3} value={c.seo.description} onChange={(e) => set("seo", { description: e.target.value })} /><Count n={c.seo.description.length} max={155} /></F>
      </>
    ),
  };

  const card = (k: Key, controls?: ReactNode, hidden = false) => (
    <div key={k} className={`rounded-xl border bg-card ${open === k ? "border-primary/50" : "border-border"} ${hidden ? "opacity-60" : ""}`}>
      <div className="flex items-center gap-1 pr-2">
        <button type="button" onClick={() => toggleOpen(k)} className="flex min-w-0 flex-1 items-center gap-2 px-4 py-3 text-left" aria-expanded={open === k}>
          <ChevronDown className={`h-4 w-4 shrink-0 transition ${open === k ? "rotate-180" : ""}`} />
          <span className="truncate font-semibold">{HOME_SECTION_LABELS[k]}</span>
          {hidden && <span className="rounded-full bg-secondary px-2 py-0.5 text-[11px]">Skjult</span>}
        </button>
        {controls}
      </div>
      {open === k && <div className="space-y-4 border-t border-border p-4">{fields[k]}</div>}
    </div>
  );

  return (
    // The editor uses the whole area under the admin bar.
    <div className="fixed inset-x-0 bottom-0 top-14 z-10 flex flex-col bg-background lg:left-60">
      <div className="flex flex-wrap items-center gap-2 border-b border-border px-4 py-2.5">
        <h1 className="mr-auto font-display text-lg font-bold">Forside</h1>
        <div className="flex rounded-lg bg-secondary p-0.5" role="radiogroup" aria-label="Vis som">
          {([["desktop", Monitor, "Computer"], ["mobile", Smartphone, "Mobil"]] as const).map(([k, Icon, l]) => (
            <button key={k} type="button" role="radio" aria-checked={device === k} onClick={() => setDevice(k)} className={`flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[13px] font-semibold ${device === k ? "bg-card shadow-sm" : "text-muted-foreground"}`}><Icon className="h-4 w-4" />{l}</button>
          ))}
        </div>
        <Button asChild variant="ghost" size="sm"><a href="/" target="_blank" rel="noreferrer"><ExternalLink className="h-4 w-4" /> Se forsiden</a></Button>
        <Button variant="ghost" size="sm" onClick={() => { if (confirm("Sæt alle tekster tilbage til standard? Det gemmes først, når du trykker Gem.")) setC(DEFAULT_HOME); }}><RotateCcw className="h-4 w-4" /> Standard</Button>
        {dirty && <Button variant="ghost" size="sm" onClick={() => setC(saved)}>Fortryd ændringer</Button>}
        <Button size="sm" onClick={() => void save()} disabled={!dirty || busy}>{busy ? "Gemmer…" : dirty ? "Gem og udgiv" : "Gemt"}</Button>
      </div>
      <div className="flex min-h-0 flex-1">
        <aside className="w-[400px] shrink-0 space-y-2 overflow-y-auto border-r border-border p-3">
          {card("hero")}
          {c.order.map((id, i) => {
            const hidden = c.hidden.includes(id);
            return card(
              id,
              <span className="flex shrink-0">
                <IconBtn label="Flyt op" disabled={i === 0} onClick={() => move(id, -1)}><ArrowUp className="h-3.5 w-3.5" /></IconBtn>
                <IconBtn label="Flyt ned" disabled={i === c.order.length - 1} onClick={() => move(id, 1)}><ArrowDown className="h-3.5 w-3.5" /></IconBtn>
                <IconBtn label={hidden ? "Vis sektionen" : "Skjul sektionen"} onClick={() => toggleHidden(id)}>{hidden ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}</IconBtn>
              </span>,
              hidden,
            );
          })}
          {card("seo")}
        </aside>
        <div className="min-w-0 flex-1 overflow-hidden bg-muted p-4">
          <Preview frame={frame} width={device === "desktop" ? 1280 : 390} />
        </div>
      </div>
    </div>
  );
}

// The real front page at a real width, scaled to fit.
function Preview({ frame, width }: { frame: React.RefObject<HTMLIFrameElement | null>; width: number }) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => e && setSize({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const scale = size.w ? Math.min(1, size.w / width) : 1;
  return (
    <div ref={box} className="relative h-full w-full">
      <div className="absolute left-1/2 top-0 origin-top overflow-hidden rounded-xl border border-border bg-white shadow-card" style={{ width, height: size.h / scale, transform: `translateX(-50%) scale(${scale})` }}>
        <iframe ref={frame} src="/?preview=true" title="Forhåndsvisning af forsiden" className="h-full w-full" />
      </div>
    </div>
  );
}

function F({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <div className="text-[13px] font-medium">{label}</div>
      {children}
    </div>
  );
}

// A heading in two lines: the second line is shown in the brand colour.
function Two({ value, onChange, label }: { value: { title: string; highlight: string }; onChange: (v: Partial<{ title: string; highlight: string }>) => void; label: string }) {
  return (
    <F label={label}>
      <Input value={value.title} onChange={(e) => onChange({ title: e.target.value })} placeholder="Første linje" />
      <Input value={value.highlight} onChange={(e) => onChange({ highlight: e.target.value })} placeholder="Anden linje (i farve)" className="mt-2" />
    </F>
  );
}

function Lines({ label, value, max, onChange, placeholder }: { label: string; value: string[]; max: number; onChange: (v: string[]) => void; placeholder: string }) {
  return (
    <F label={label}>
      <div className="space-y-2">
        {value.map((v, i) => (
          <div key={i} className="flex gap-1">
            <Input value={v} onChange={(e) => onChange(value.map((x, j) => (j === i ? e.target.value : x)))} placeholder={placeholder} />
            <IconBtn label="Fjern" onClick={() => onChange(value.filter((_, j) => j !== i))}><X className="h-3.5 w-3.5" /></IconBtn>
          </div>
        ))}
        {value.length < max && <Button size="sm" variant="outline" onClick={() => onChange([...value, ""])}><Plus className="h-3.5 w-3.5" /> Tilføj</Button>}
      </div>
    </F>
  );
}

function Items<T>({ items, max, onChange, fresh, addLabel, render }: { items: T[]; max: number; onChange: (v: T[]) => void; fresh: T; addLabel: string; render: (it: T, update: (patch: Partial<T> | T) => void) => ReactNode }) {
  const update = (i: number) => (patch: Partial<T> | T) => onChange(items.map((x, j) => (j === i ? (Array.isArray(patch) ? (patch as T) : { ...x, ...patch }) : x)));
  const move = (i: number, d: -1 | 1) => {
    const a = [...items];
    const j = i + d;
    if (j < 0 || j >= a.length) return;
    [a[i], a[j]] = [a[j]!, a[i]!];
    onChange(a);
  };
  return (
    <div className="space-y-2">
      {items.map((it, i) => (
        <div key={i} className="space-y-2 rounded-lg border border-border bg-background p-2.5">
          {render(it, update(i))}
          <div className="flex justify-end">
            <IconBtn label="Flyt op" disabled={i === 0} onClick={() => move(i, -1)}><ArrowUp className="h-3.5 w-3.5" /></IconBtn>
            <IconBtn label="Flyt ned" disabled={i === items.length - 1} onClick={() => move(i, 1)}><ArrowDown className="h-3.5 w-3.5" /></IconBtn>
            <IconBtn label="Fjern" onClick={() => onChange(items.filter((_, j) => j !== i))}><X className="h-3.5 w-3.5" /></IconBtn>
          </div>
        </div>
      ))}
      {items.length < max && <Button size="sm" variant="outline" onClick={() => onChange([...items, structuredClone(fresh)])}><Plus className="h-3.5 w-3.5" /> {addLabel}</Button>}
    </div>
  );
}

function IconBtn({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: ReactNode }) {
  return (
    <button type="button" aria-label={label} title={label} disabled={disabled} onClick={onClick} className="grid h-7 w-7 place-items-center rounded-md text-muted-foreground hover:bg-secondary hover:text-foreground disabled:opacity-30">
      {children}
    </button>
  );
}

const Count = ({ n, max }: { n: number; max: number }) => <div className={`text-right text-[12px] ${n > max ? "text-destructive" : "text-muted-foreground"}`}>{n}/{max}</div>;
