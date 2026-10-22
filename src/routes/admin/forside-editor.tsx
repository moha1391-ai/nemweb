import { createFileRoute, Link, redirect, useRouter } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Check, CircleCheck, ExternalLink, Eye, EyeOff, LayoutList, Loader2, Monitor, Plus, Redo2, Search, Smartphone, Sparkles, Undo2, X, AlertTriangle, type LucideIcon, LayoutTemplate, Images, ListChecks, MessageSquareQuote, CreditCard, Scale, CircleHelp, Megaphone } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { ImagePicker } from "@/components/image-picker";
import { getAdminMe } from "@/functions/auth";
import { adminGetSettings, adminPublishHome, adminUpdateSetting, adminUploadImage } from "@/functions/admin";
import { blobToBase64, compressImage } from "@/lib/image";
import { FACT_ICONS, HOME_SECTION_LABELS, PREVIEW_DRAFT, PREVIEW_EDIT, PREVIEW_READY, PREVIEW_SCROLL, PREVIEW_SELECT, PREVIEW_SELECTED, setAtPath, withHomeDefaults, type HomeContent, type HomeSectionId } from "@/lib/home-content";

/*
 * Admin → Forside, built like the customers' editor: the real front page fills the screen
 * (click a text to change it, click a section for its panel), a row of sections over it, one
 * panel at a time on the right. Changes are saved as a draft as you go; "Udgiv" makes them live.
 */
// Its own page, outside the admin menu, so the whole front page fits on screen.
export const Route = createFileRoute("/admin/forside-editor")({
  beforeLoad: async () => {
    const me = await getAdminMe();
    if (!me) throw redirect({ to: "/admin/login" });
  },
  loader: async () => {
    const { values } = await adminGetSettings();
    const published = withHomeDefaults(values["content.home"]);
    return { published, draft: values["content.homeDraft"] ? withHomeDefaults(values["content.homeDraft"]) : null };
  },
  head: () => ({ meta: [{ title: "Forside – NemWeb admin" }] }),
  component: HomeEditor,
});

type Key = "hero" | HomeSectionId | "seo" | "sections";
const ICON_LABELS: Record<(typeof FACT_ICONS)[number], string> = { palette: "Palet", layers: "Lag", dices: "Terninger", image: "Billede", shield: "Skjold", phone: "Mobil", zap: "Lyn", clock: "Ur", heart: "Hjerte", star: "Stjerne", search: "Søg", sparkles: "Gnister" };
const KEY_ICON: Record<Key, LucideIcon> = { hero: LayoutTemplate, examples: Images, facts: ListChecks, testimonials: MessageSquareQuote, pricing: CreditCard, compare: Scale, faq: CircleHelp, cta: Megaphone, seo: Search, sections: LayoutList };
const title = (k: Key) => (k === "sections" ? "Afsnit" : HOME_SECTION_LABELS[k]);

const uploadImage = async (file: File) => {
  const { blob, width, height } = await compressImage(file);
  const res = await adminUploadImage({ data: { data: await blobToBase64(blob), width, height } });
  if (!res.ok) throw new Error(res.error);
  return res.url;
};

function HomeEditor() {
  const { published, draft } = Route.useLoaderData();
  const router = useRouter();
  const [c, setC] = useState<HomeContent>(draft ?? published);
  const [past, setPast] = useState<HomeContent[]>([]);
  const [future, setFuture] = useState<HomeContent[]>([]);
  const [panel, setPanel] = useState<Key | null>(null);
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const [status, setStatus] = useState<"saved" | "saving" | "error">("saved");
  const [publishing, setPublishing] = useState(false);
  const frame = useRef<HTMLIFrameElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const latest = useRef(c);
  latest.current = c;
  const changed = JSON.stringify(c) !== JSON.stringify(published);

  // The draft is saved a moment after each change (and nothing is kept when it equals the live page).
  const saveDraft = useCallback(async () => {
    timer.current = undefined;
    const cur = latest.current;
    const same = JSON.stringify(cur) === JSON.stringify(published);
    const res = await adminUpdateSetting({ data: { key: "content.homeDraft", value: same ? null : cur } }).catch(() => ({ ok: false as const, error: "" }));
    if (latest.current === cur) setStatus(res.ok ? "saved" : "error");
  }, [published]);
  const update = useCallback(
    (fn: (x: HomeContent) => HomeContent) => {
      setC((cur) => {
        const next = fn(cur);
        if (JSON.stringify(next) === JSON.stringify(cur)) return cur;
        setPast((p) => [...p.slice(-49), cur]);
        setFuture([]);
        return next;
      });
      setStatus("saving");
      clearTimeout(timer.current);
      timer.current = setTimeout(() => void saveDraft(), 700);
    },
    [saveDraft],
  );
  const restore = (to: HomeContent, from: "undo" | "redo") => {
    if (from === "undo") {
      setFuture((f) => [c, ...f]);
      setPast((p) => p.slice(0, -1));
    } else {
      setPast((p) => [...p, c]);
      setFuture((f) => f.slice(1));
    }
    setC(to);
    setStatus("saving");
    clearTimeout(timer.current);
    timer.current = setTimeout(() => void saveDraft(), 300);
  };
  const undo = () => past.length && restore(past[past.length - 1]!, "undo");
  const redo = () => future.length && restore(future[0]!, "redo");

  // Talking to the front page in the frame.
  const send = (msg: object) => frame.current?.contentWindow?.postMessage(msg, window.location.origin);
  const open = (k: Key | null) => {
    setPanel(k);
    send({ type: PREVIEW_SELECTED, section: k });
    if (k && k !== "seo" && k !== "sections") send({ type: PREVIEW_SCROLL, section: k });
  };
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.source !== frame.current?.contentWindow) return;
      const msg = e.data as { type?: string; section?: string; path?: string; value?: string };
      if (msg.type === PREVIEW_READY) {
        send({ type: PREVIEW_DRAFT, content: latest.current });
        send({ type: PREVIEW_SELECTED, section: panel });
      }
      if (msg.type === PREVIEW_SELECT && msg.section) {
        setPanel(msg.section as Key);
        send({ type: PREVIEW_SELECTED, section: msg.section });
      }
      if (msg.type === PREVIEW_EDIT && msg.path && typeof msg.value === "string") update((x) => setAtPath(x, msg.path!, msg.value!));
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  });
  useEffect(() => {
    const t = setTimeout(() => send({ type: PREVIEW_DRAFT, content: c }), 80);
    return () => clearTimeout(t);
  }, [c]);
  // Ctrl/Cmd+Z, as in the customers' editor (not while typing in a field).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== "z" || (e.target as HTMLElement | null)?.closest("input, textarea")) return;
      e.preventDefault();
      if (e.shiftKey) redo();
      else undo();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });
  useEffect(() => {
    if (status !== "saving") return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [status]);

  const set = <K extends keyof HomeContent>(k: K, v: Partial<HomeContent[K]>) => update((x) => ({ ...x, [k]: { ...(x[k] as object), ...v } }));
  const move = (id: HomeSectionId, dir: -1 | 1) =>
    update((x) => {
      const o = [...x.order];
      const i = o.indexOf(id);
      const j = i + dir;
      if (j < 0 || j >= o.length) return x;
      [o[i], o[j]] = [o[j]!, o[i]!];
      return { ...x, order: o };
    });
  const setHidden = (id: HomeSectionId, hide: boolean) => update((x) => ({ ...x, hidden: hide ? [...new Set([...x.hidden, id])] : x.hidden.filter((h) => h !== id) }));

  const publish = async () => {
    setPublishing(true);
    if (timer.current) {
      clearTimeout(timer.current);
      await saveDraft();
    }
    const res = await adminPublishHome().catch(() => null);
    setPublishing(false);
    if (!res?.ok) {
      toast.error("Forsiden kunne ikke udgives. Prøv igen.");
      return;
    }
    toast.success("Forsiden er udgivet og vises nu for alle.");
    await router.invalidate();
  };
  const discard = async () => {
    if (!confirm("Kassér alle ændringer, der ikke er udgivet?")) return;
    clearTimeout(timer.current);
    setPast((p) => [...p, c]);
    setC(published);
    await adminUpdateSetting({ data: { key: "content.homeDraft", value: null } }).catch(() => null);
    setStatus("saved");
  };

  const fields: Record<Exclude<Key, "sections">, ReactNode> = {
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
    testimonials: (
      <>
        <p className="rounded-lg bg-secondary/60 p-3 text-[13px]">Kun rigtige udtalelser fra rigtige kunder, som har sagt ja til at blive citeret. Sektionen vises først, når der er mindst én.</p>
        <F label="Lille mærke"><Input value={c.testimonials.tag} onChange={(e) => set("testimonials", { tag: e.target.value })} /></F>
        <Two value={c.testimonials} onChange={(v) => set("testimonials", v)} label="Overskrift" />
        <Items
          items={c.testimonials.items}
          max={12}
          onChange={(items) => set("testimonials", { items })}
          fresh={{ quote: "", name: "", role: "", image: "" }}
          addLabel="Tilføj udtalelse"
          render={(it, up) => (
            <>
              <Textarea rows={3} value={it.quote} onChange={(e) => up({ quote: e.target.value })} placeholder="Hvad sagde kunden?" />
              <div className="grid grid-cols-2 gap-2">
                <Input value={it.name} onChange={(e) => up({ name: e.target.value })} placeholder="Navn" />
                <Input value={it.role} onChange={(e) => up({ role: e.target.value })} placeholder="Virksomhed, fx Salon Lyng" />
              </div>
              <ImagePicker value={it.image} photo emptyHint="Valgfrit: et portræt. Ellers vises forbogstavet." onChange={(image) => up({ image })} upload={uploadImage} />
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

  const sectionTools = (id: HomeSectionId) => {
    const i = c.order.indexOf(id);
    const hidden = c.hidden.includes(id);
    return (
      <div className="flex items-center gap-2 rounded-xl border border-border p-3">
        <label className="flex flex-1 items-center gap-3 text-[14px]"><Switch checked={!hidden} onCheckedChange={(on) => setHidden(id, !on)} /> {hidden ? "Skjult på forsiden" : "Vises på forsiden"}</label>
        <IconBtn label="Flyt op" disabled={i === 0} onClick={() => move(id, -1)}><ArrowUp className="h-4 w-4" /></IconBtn>
        <IconBtn label="Flyt ned" disabled={i === c.order.length - 1} onClick={() => move(id, 1)}><ArrowDown className="h-4 w-4" /></IconBtn>
      </div>
    );
  };
  const sectionsList = (
    <div className="space-y-2">
      <p className="text-[13px] text-muted-foreground">Rækkefølgen på forsiden. Topsektionen er altid øverst.</p>
      {c.order.map((id, i) => {
        const hidden = c.hidden.includes(id);
        const Icon = KEY_ICON[id];
        return (
          <div key={id} className={`flex items-center gap-1 rounded-xl border border-border bg-card pr-1 ${hidden ? "opacity-60" : ""}`}>
            <button type="button" onClick={() => open(id)} className="flex min-w-0 flex-1 items-center gap-3 px-3 py-2.5 text-left">
              <Icon className="h-4 w-4 text-muted-foreground" />
              <span className="truncate font-semibold">{HOME_SECTION_LABELS[id]}</span>
              {hidden && <span className="rounded-full bg-secondary px-2 py-0.5 text-[11px]">Skjult</span>}
            </button>
            <IconBtn label="Flyt op" disabled={i === 0} onClick={() => move(id, -1)}><ArrowUp className="h-3.5 w-3.5" /></IconBtn>
            <IconBtn label="Flyt ned" disabled={i === c.order.length - 1} onClick={() => move(id, 1)}><ArrowDown className="h-3.5 w-3.5" /></IconBtn>
            <IconBtn label={hidden ? "Vis" : "Skjul"} onClick={() => setHidden(id, !hidden)}>{hidden ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}</IconBtn>
          </div>
        );
      })}
    </div>
  );
  const body = panel === "sections" ? sectionsList : panel ? (
    <div className="space-y-4">
      {panel !== "hero" && panel !== "seo" && sectionTools(panel)}
      {fields[panel]}
    </div>
  ) : null;
  const Title = panel ? KEY_ICON[panel] : LayoutList;
  const tasks: Key[] = ["hero", ...c.order, "sections", "seo"];
  const statusEl = (
    <span role="status" aria-live="polite" className={`flex items-center gap-1.5 text-[13px] font-medium ${status === "error" ? "text-destructive" : "text-primary"}`}>
      {status === "error" ? <><AlertTriangle className="h-4 w-4" />Kunne ikke gemme</> : status === "saving" ? <><Loader2 className="h-4 w-4 animate-spin" />Gemmer…</> : <><CircleCheck className="h-4 w-4" />Gemmes automatisk</>}
    </span>
  );

  return (
    <div className="flex h-[100dvh] flex-col bg-background text-foreground">
      <header className="flex flex-wrap items-center gap-3 border-b border-border px-4 py-2.5">
        <Button asChild variant="ghost" size="icon" aria-label="Tilbage til admin"><Link to="/admin/forside"><ArrowLeft className="h-4 w-4" /></Link></Button>
        <div className="leading-tight">
          <div className="text-[12px] text-muted-foreground">Du retter</div>
          <div className="font-display text-[15px] font-bold">NemWebs forside</div>
        </div>
        <div className="flex rounded-xl bg-secondary p-1" role="radiogroup" aria-label="Vis som">
          {([["desktop", Monitor, "Computer"], ["mobile", Smartphone, "Mobil"]] as const).map(([k, Icon, l]) => (
            <button key={k} type="button" role="radio" aria-checked={device === k} onClick={() => setDevice(k)} className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-semibold ${device === k ? "bg-card shadow-sm" : "text-muted-foreground"}`}><Icon className="h-4 w-4" />{l}</button>
          ))}
        </div>
        {statusEl}
        <div className="ml-auto flex items-center gap-1">
          <Button variant="ghost" size="sm" onClick={undo} disabled={!past.length} title="Fortryd (Ctrl+Z)"><Undo2 className="h-4 w-4" /> Fortryd</Button>
          <Button variant="ghost" size="icon" onClick={redo} disabled={!future.length} aria-label="Gentag"><Redo2 className="h-4 w-4" /></Button>
          <Button asChild variant="ghost" size="sm"><a href="/" target="_blank" rel="noreferrer"><ExternalLink className="h-4 w-4" /> Se forsiden</a></Button>
          {changed && <Button variant="ghost" size="sm" onClick={() => void discard()}>Kassér ændringer</Button>}
          {changed ? (
            <button type="button" onClick={() => void publish()} disabled={publishing} className="ml-1 flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 py-1 pl-4 pr-1 text-[14px] font-semibold transition hover:bg-primary/15 disabled:opacity-60">
              Udgiv ændringer <span className="grid h-8 w-8 place-items-center rounded-full bg-primary text-primary-foreground">{publishing ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}</span>
            </button>
          ) : (
            <span className="ml-1 flex items-center gap-2 rounded-full border border-border py-2 pl-4 pr-4 text-[14px] font-semibold text-muted-foreground"><Check className="h-4 w-4" /> Udgivet</span>
          )}
        </div>
      </header>

      <nav aria-label="Sektioner" className="no-scrollbar flex shrink-0 gap-2 overflow-x-auto border-b border-border px-4 py-2">
        {tasks.map((k) => {
          const Icon = KEY_ICON[k];
          const on = panel === k;
          const hidden = k !== "hero" && k !== "seo" && k !== "sections" && c.hidden.includes(k);
          return (
            <button key={k} type="button" onClick={() => open(on ? null : k)} aria-pressed={on} className={`flex shrink-0 items-center gap-2 rounded-xl border px-3.5 py-2 text-[14px] font-semibold transition ${on ? "border-primary bg-primary/10 ring-2 ring-primary/20" : hidden ? "border-dashed border-border text-muted-foreground" : "border-border bg-card hover:border-foreground/30"}`}>
              {hidden ? <EyeOff className="h-4 w-4" /> : <Icon className="h-4 w-4" />} {title(k)}
            </button>
          );
        })}
      </nav>

      <div className="flex min-h-0 flex-1">
        <div className="relative min-w-0 flex-1 overflow-hidden bg-muted p-4">
          <Preview frame={frame} width={device === "desktop" ? 1280 : 390} />
          <p className="pointer-events-none absolute bottom-6 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-full bg-foreground px-5 py-2.5 text-[13px] font-medium text-background shadow-lg"><Sparkles className="h-4 w-4" /> Klik på en tekst for at rette den. Klik på en sektion for flere valg.</p>
        </div>
        {panel && body && (
          <aside className="flex w-[440px] shrink-0 flex-col border-l border-border bg-card">
            <div className="flex items-center gap-3 border-b border-border px-5 py-4">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-primary/10 text-primary"><Title className="h-5 w-5" /></span>
              <h2 className="min-w-0 flex-1 truncate font-display text-lg font-bold">{title(panel)}</h2>
              <Button variant="ghost" size="icon" onClick={() => open(null)} aria-label="Luk" className="rounded-full bg-secondary"><X className="h-4 w-4" /></Button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto p-5">{body}</div>
            <div className="border-t border-border px-5 py-3">{statusEl}</div>
          </aside>
        )}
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
