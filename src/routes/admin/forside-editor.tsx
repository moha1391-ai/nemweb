import { createFileRoute, Link, redirect, useRouter } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ChevronDown, FileText, Settings2, Trash2, ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Check, CircleCheck, ExternalLink, Eye, EyeOff, LayoutList, Loader2, Monitor, Plus, Redo2, Search, Smartphone, Sparkles, Undo2, X, AlertTriangle, type LucideIcon, LayoutTemplate, Images, ListChecks, MessageSquareQuote, CreditCard, Scale, CircleHelp, Megaphone } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { ImagePicker } from "@/components/image-picker";
import { getAdminMe } from "@/functions/auth";
import { adminGetSettings, adminPublishHome, adminUpdateSetting, adminUploadImage } from "@/functions/admin";
import { blobToBase64, compressImage } from "@/lib/image";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { BLOCK_INFO, BLOCK_TYPES, newBlock, newPage, pagesSchema, RESERVED_SLUGS, setPageAtPath, type BlockType, type MarketingPage, type PageBlock } from "@/lib/marketing-pages";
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
    return {
      published,
      draft: values["content.homeDraft"] ? withHomeDefaults(values["content.homeDraft"]) : null,
      pagesPublished: values["content.pages"],
      pagesDraft: values["content.pagesDraft"],
    };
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

// Everything the editor changes: the front page and the extra pages, saved and published together.
type Doc = { home: HomeContent; pages: MarketingPage[] };
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

function HomeEditor() {
  const { published, draft, pagesPublished, pagesDraft } = Route.useLoaderData();
  const router = useRouter();
  const live = useMemo<Doc>(() => ({ home: published, pages: pagesPublished }), [published, pagesPublished]);
  const [doc, setDoc] = useState<Doc>({ home: draft ?? published, pages: pagesDraft ?? pagesPublished });
  const c = doc.home;
  const [past, setPast] = useState<Doc[]>([]);
  const [future, setFuture] = useState<Doc[]>([]);
  // The page being edited: null is the front page.
  const [pageId, setPageId] = useState<string | null>(null);
  const page = doc.pages.find((x) => x.id === pageId) ?? null;
  // The preview's address is fixed while a page is open (the editor sends its content anyway).
  const [frameSrc, setFrameSrc] = useState("/?preview=true");
  const [panel, setPanel] = useState<string | null>(null);
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const [status, setStatus] = useState<"saved" | "saving" | "error">("saved");
  const [problem, setProblem] = useState<string | null>(null);
  const [publishing, setPublishing] = useState(false);
  const frame = useRef<HTMLIFrameElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const latest = useRef(doc);
  latest.current = doc;
  const pageRef = useRef(pageId);
  pageRef.current = pageId;
  const changed = !same(doc, live);

  // The drafts are saved a moment after each change (nothing is kept when it equals the live version).
  const saveDraft = useCallback(async () => {
    timer.current = undefined;
    const cur = latest.current;
    const check = pagesSchema.safeParse(cur.pages);
    if (!check.success) {
      setProblem(check.error.issues[0]?.message ?? "En side er ikke udfyldt rigtigt.");
      setStatus("error");
      return;
    }
    setProblem(null);
    const [a, b] = await Promise.all([
      adminUpdateSetting({ data: { key: "content.homeDraft", value: same(cur.home, live.home) ? null : cur.home } }).catch(() => ({ ok: false as const, error: "" })),
      adminUpdateSetting({ data: { key: "content.pagesDraft", value: same(cur.pages, live.pages) ? null : cur.pages } }).catch(() => ({ ok: false as const, error: "" })),
    ]);
    if (latest.current === cur) setStatus(a.ok && b.ok ? "saved" : "error");
  }, [live]);
  const updateDoc = useCallback(
    (fn: (x: Doc) => Doc) => {
      setDoc((cur) => {
        const next = fn(cur);
        if (same(next, cur)) return cur;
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
  const update = useCallback((fn: (x: HomeContent) => HomeContent) => updateDoc((d) => ({ ...d, home: fn(d.home) })), [updateDoc]);
  const updatePage = useCallback((id: string, fn: (x: MarketingPage) => MarketingPage) => updateDoc((d) => ({ ...d, pages: d.pages.map((x) => (x.id === id ? fn(x) : x)) })), [updateDoc]);
  const restore = (to: Doc, from: "undo" | "redo") => {
    if (from === "undo") {
      setFuture((f) => [doc, ...f]);
      setPast((p) => p.slice(0, -1));
    } else {
      setPast((p) => [...p, doc]);
      setFuture((f) => f.slice(1));
    }
    setDoc(to);
    setStatus("saving");
    clearTimeout(timer.current);
    timer.current = setTimeout(() => void saveDraft(), 300);
  };
  const undo = () => past.length && restore(past[past.length - 1]!, "undo");
  const redo = () => future.length && restore(future[0]!, "redo");

  // Talking to the page in the frame: the front page, or the extra page being edited.
  const current = (d: Doc, id: string | null) => (id ? d.pages.find((x) => x.id === id) ?? null : d.home);
  const send = (msg: object) => frame.current?.contentWindow?.postMessage(msg, window.location.origin);
  const open = (k: string | null) => {
    setPanel(k);
    send({ type: PREVIEW_SELECTED, section: k });
    if (k && !["seo", "sections", "page", "add"].includes(k)) send({ type: PREVIEW_SCROLL, section: k });
  };
  const goTo = (id: string | null) => {
    setPageId(id);
    setPanel(null);
    const target = id ? latest.current.pages.find((x) => x.id === id) : null;
    setFrameSrc(target ? `/${target.slug}?preview=true` : "/?preview=true");
  };
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.source !== frame.current?.contentWindow) return;
      const msg = e.data as { type?: string; section?: string; path?: string; value?: string };
      if (msg.type === PREVIEW_READY) {
        send({ type: PREVIEW_DRAFT, content: current(latest.current, pageRef.current) });
        send({ type: PREVIEW_SELECTED, section: panel });
      }
      if (msg.type === PREVIEW_SELECT && msg.section) {
        setPanel(msg.section);
        send({ type: PREVIEW_SELECTED, section: msg.section });
      }
      if (msg.type === PREVIEW_EDIT && msg.path && typeof msg.value === "string") {
        const id = pageRef.current;
        if (id) updatePage(id, (x) => setPageAtPath(x, msg.path!, msg.value!));
        else update((x) => setAtPath(x, msg.path!, msg.value!));
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  });
  useEffect(() => {
    const t = setTimeout(() => send({ type: PREVIEW_DRAFT, content: current(doc, pageId) }), 80);
    return () => clearTimeout(t);
  }, [doc, pageId]);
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
    if (!pagesSchema.safeParse(latest.current.pages).success) {
      setPublishing(false);
      toast.error("Ret fejlen på siden først.");
      return;
    }
    const res = await adminPublishHome().catch(() => null);
    setPublishing(false);
    if (!res?.ok) {
      toast.error("Ændringerne kunne ikke udgives. Prøv igen.");
      return;
    }
    toast.success("Ændringerne er udgivet og vises nu for alle.");
    await router.invalidate();
  };
  const discard = async () => {
    if (!confirm("Kassér alle ændringer, der ikke er udgivet (forsiden og siderne)?")) return;
    clearTimeout(timer.current);
    setPast((p) => [...p, doc]);
    setDoc(live);
    if (pageId && !live.pages.some((x) => x.id === pageId)) goTo(null);
    await Promise.all([adminUpdateSetting({ data: { key: "content.homeDraft", value: null } }), adminUpdateSetting({ data: { key: "content.pagesDraft", value: null } })]).catch(() => null);
    setProblem(null);
    setStatus("saved");
  };
  const addPage = (name: string) => {
    const pg = newPage(name.trim() || "Ny side", [...doc.pages.map((x) => x.slug)]);
    updateDoc((d) => ({ ...d, pages: [...d.pages, pg] }));
    latest.current = { ...latest.current, pages: [...latest.current.pages, pg] };
    goTo(pg.id);
    setPanel("page");
  };
  const removePage = (id: string) => {
    if (!confirm("Slet siden? Den forsvinder fra NemWeb, når du udgiver.")) return;
    goTo(null);
    updateDoc((d) => ({ ...d, pages: d.pages.filter((x) => x.id !== id) }));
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
  const homeKey = panel as Key | null;
  const block = page && panel ? page.blocks.find((b) => b.id === panel) : undefined;
  const blockIndex = page && block ? page.blocks.indexOf(block) : -1;
  const body = page ? (
    panel === "page" ? (
      <PageSettings page={page} problem={problem} onChange={(fn) => updatePage(page.id, fn)} onDelete={() => removePage(page.id)} />
    ) : panel === "add" ? (
      <AddBlock onAdd={(type) => {
        const b = newBlock(type);
        // New blocks go before a closing call to action, which normally ends the page.
        updatePage(page.id, (x) => { const at = x.blocks.at(-1)?.type === "cta" && type !== "cta" ? x.blocks.length - 1 : x.blocks.length; const a = [...x.blocks]; a.splice(at, 0, b); return { ...x, blocks: a }; });
        open(b.id);
      }} />
    ) : block ? (
      <BlockFields
        block={block}
        index={blockIndex}
        count={page.blocks.length}
        onChange={(next) => updatePage(page.id, (x) => ({ ...x, blocks: x.blocks.map((y) => (y.id === block.id ? next : y)) }))}
        onMove={(d) => updatePage(page.id, (x) => { const a = [...x.blocks]; const j = blockIndex + d; if (j < 0 || j >= a.length) return x; [a[blockIndex], a[j]] = [a[j]!, a[blockIndex]!]; return { ...x, blocks: a }; })}
        onDelete={() => { updatePage(page.id, (x) => ({ ...x, blocks: x.blocks.filter((y) => y.id !== block.id) })); open(null); }}
      />
    ) : null
  ) : homeKey === "sections" ? sectionsList : homeKey && fields[homeKey as Exclude<Key, "sections">] ? (
    <div className="space-y-4">
      {homeKey !== "hero" && homeKey !== "seo" && sectionTools(homeKey as HomeSectionId)}
      {fields[homeKey as Exclude<Key, "sections">]}
    </div>
  ) : null;
  const Title = page ? (panel === "page" ? Settings2 : panel === "add" ? Plus : FileText) : homeKey && KEY_ICON[homeKey] ? KEY_ICON[homeKey] : LayoutList;
  const panelTitle = page ? (panel === "page" ? "Sideindstillinger" : panel === "add" ? "Tilføj blok" : block ? BLOCK_INFO[block.type].label : "") : homeKey && homeKey in KEY_ICON ? title(homeKey) : "";
  const tasks: Key[] = ["hero", ...c.order, "sections", "seo"];
  const statusEl = (
    <span role="status" aria-live="polite" className={`flex items-center gap-1.5 text-[13px] font-medium ${status === "error" ? "text-destructive" : "text-primary"}`}>
      {status === "error" ? <><AlertTriangle className="h-4 w-4" />{problem ?? "Kunne ikke gemme"}</> : status === "saving" ? <><Loader2 className="h-4 w-4 animate-spin" />Gemmer…</> : <><CircleCheck className="h-4 w-4" />Gemmes automatisk</>}
    </span>
  );

  return (
    <div className="flex h-[100dvh] flex-col bg-background text-foreground">
      <header className="flex flex-wrap items-center gap-3 border-b border-border px-4 py-2.5">
        <Button asChild variant="ghost" size="icon" aria-label="Tilbage til admin"><Link to="/admin/forside"><ArrowLeft className="h-4 w-4" /></Link></Button>
        <PageSwitcher pages={doc.pages} current={page} onPick={goTo} onAdd={addPage} />
        <div className="flex rounded-xl bg-secondary p-1" role="radiogroup" aria-label="Vis som">
          {([["desktop", Monitor, "Computer"], ["mobile", Smartphone, "Mobil"]] as const).map(([k, Icon, l]) => (
            <button key={k} type="button" role="radio" aria-checked={device === k} onClick={() => setDevice(k)} className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-semibold ${device === k ? "bg-card shadow-sm" : "text-muted-foreground"}`}><Icon className="h-4 w-4" />{l}</button>
          ))}
        </div>
        {statusEl}
        <div className="ml-auto flex items-center gap-1">
          <Button variant="ghost" size="sm" onClick={undo} disabled={!past.length} title="Fortryd (Ctrl+Z)"><Undo2 className="h-4 w-4" /> Fortryd</Button>
          <Button variant="ghost" size="icon" onClick={redo} disabled={!future.length} aria-label="Gentag"><Redo2 className="h-4 w-4" /></Button>
          <Button asChild variant="ghost" size="sm"><a href={page ? `/${page.slug}` : "/"} target="_blank" rel="noreferrer"><ExternalLink className="h-4 w-4" /> {page ? "Se siden" : "Se forsiden"}</a></Button>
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
        {page ? (
          <>
            {page.blocks.map((b) => {
              const on = panel === b.id;
              return (
                <button key={b.id} type="button" onClick={() => open(on ? null : b.id)} aria-pressed={on} className={`flex shrink-0 items-center gap-2 rounded-xl border px-3.5 py-2 text-[14px] font-semibold transition ${on ? "border-primary bg-primary/10 ring-2 ring-primary/20" : "border-border bg-card hover:border-foreground/30"}`}>
                  <FileText className="h-4 w-4" /> {BLOCK_INFO[b.type].label}
                </button>
              );
            })}
            <button type="button" onClick={() => open(panel === "add" ? null : "add")} aria-pressed={panel === "add"} className="flex shrink-0 items-center gap-2 rounded-xl border border-dashed border-primary/50 px-3.5 py-2 text-[14px] font-semibold text-primary"><Plus className="h-4 w-4" /> Tilføj blok</button>
            <button type="button" onClick={() => open(panel === "page" ? null : "page")} aria-pressed={panel === "page"} className={`flex shrink-0 items-center gap-2 rounded-xl border px-3.5 py-2 text-[14px] font-semibold ${panel === "page" ? "border-primary bg-primary/10" : "border-border bg-card"}`}><Settings2 className="h-4 w-4" /> Sideindstillinger</button>
          </>
        ) : (
          <>{tasks.map((k) => {
          const Icon = KEY_ICON[k];
          const on = panel === k;
          const hidden = k !== "hero" && k !== "seo" && k !== "sections" && c.hidden.includes(k);
          return (
            <button key={k} type="button" onClick={() => open(on ? null : k)} aria-pressed={on} className={`flex shrink-0 items-center gap-2 rounded-xl border px-3.5 py-2 text-[14px] font-semibold transition ${on ? "border-primary bg-primary/10 ring-2 ring-primary/20" : hidden ? "border-dashed border-border text-muted-foreground" : "border-border bg-card hover:border-foreground/30"}`}>
              {hidden ? <EyeOff className="h-4 w-4" /> : <Icon className="h-4 w-4" />} {title(k)}
            </button>
          );
        })}</>
        )}
      </nav>

      <div className="flex min-h-0 flex-1">
        <div className="relative min-w-0 flex-1 overflow-hidden bg-muted p-4">
          <Preview key={frameSrc} frame={frame} src={frameSrc} width={device === "desktop" ? 1280 : 390} />
          <p className="pointer-events-none absolute bottom-6 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-full bg-foreground px-5 py-2.5 text-[13px] font-medium text-background shadow-lg"><Sparkles className="h-4 w-4" /> Klik på en tekst for at rette den. Klik på en sektion for flere valg.</p>
        </div>
        {panel && body && (
          <aside className="flex w-[440px] shrink-0 flex-col border-l border-border bg-card">
            <div className="flex items-center gap-3 border-b border-border px-5 py-4">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-primary/10 text-primary"><Title className="h-5 w-5" /></span>
              <h2 className="min-w-0 flex-1 truncate font-display text-lg font-bold">{panelTitle}</h2>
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

// "Du retter: Forside · Skift side": the front page, the extra pages, and a new one.
function PageSwitcher({ pages, current, onPick, onAdd }: { pages: MarketingPage[]; current: MarketingPage | null; onPick: (id: string | null) => void; onAdd: (name: string) => void }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const row = "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[14px] hover:bg-secondary";
  const pick = (id: string | null) => {
    onPick(id);
    setOpen(false);
  };
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button type="button" className="flex items-center gap-2 rounded-2xl border border-border py-1 pl-3 pr-1 hover:border-foreground/30" aria-label="Skift side">
          <span className="text-left leading-tight">
            <span className="block text-[12px] text-muted-foreground">Du retter</span>
            <span className="block max-w-[12rem] truncate font-display text-[15px] font-bold">{current ? current.title || "Uden navn" : "Forside"}</span>
          </span>
          <span className="flex items-center gap-1 rounded-xl bg-primary/10 px-2.5 py-1.5 text-[13px] font-semibold">Skift side <ChevronDown className={`h-4 w-4 transition ${open ? "rotate-180" : ""}`} /></span>
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-80 p-3">
        <div className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Sider</div>
        <button type="button" className={`${row} ${!current ? "bg-primary/10 font-semibold" : ""}`} onClick={() => pick(null)}>
          <LayoutTemplate className="h-4 w-4 text-muted-foreground" /> <span className="flex-1">Forside</span> {!current && <Check className="h-4 w-4 text-primary" />}
        </button>
        {pages.map((pg) => (
          <button key={pg.id} type="button" className={`${row} ${current?.id === pg.id ? "bg-primary/10 font-semibold" : ""}`} onClick={() => pick(pg.id)}>
            <FileText className="h-4 w-4 text-muted-foreground" />
            <span className="min-w-0 flex-1"><span className="block truncate">{pg.title || "Uden navn"}</span><span className="block truncate text-[12px] text-muted-foreground">/{pg.slug}{pg.inMenu ? " · i menuen" : ""}</span></span>
            {current?.id === pg.id && <Check className="h-4 w-4 text-primary" />}
          </button>
        ))}
        <form
          className="mt-2 flex gap-2 border-t border-border pt-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (!name.trim()) return;
            onAdd(name);
            setName("");
            setOpen(false);
          }}
        >
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Ny side, fx Om os" aria-label="Navn på ny side" />
          <Button type="submit" size="sm" disabled={!name.trim()}><Plus className="h-4 w-4" /> Opret</Button>
        </form>
      </PopoverContent>
    </Popover>
  );
}

function PageSettings({ page, problem, onChange, onDelete }: { page: MarketingPage; problem: string | null; onChange: (fn: (p: MarketingPage) => MarketingPage) => void; onDelete: () => void }) {
  const reserved = RESERVED_SLUGS.includes(page.slug);
  return (
    <div className="space-y-5">
      <F label="Navn (i menuen)"><Input value={page.title} onChange={(e) => onChange((p) => ({ ...p, title: e.target.value }))} /></F>
      <F label="Adresse">
        <div className="flex items-center gap-1 text-[14px]"><span className="text-muted-foreground">nemweb.dk/</span><Input value={page.slug} onChange={(e) => onChange((p) => ({ ...p, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "") }))} /></div>
        {reserved ? <p className="text-[12px] text-destructive">Den adresse bruges allerede af NemWeb. Vælg en anden.</p> : problem ? <p className="text-[12px] text-destructive">{problem}</p> : <p className="text-[12px] text-muted-foreground">Fx om-os. Små bogstaver, tal og bindestreg.</p>}
      </F>
      <label className="flex items-center justify-between rounded-xl border border-border p-3 text-[14px]">
        <span><span className="block font-semibold">Vis i menuen</span><span className="block text-[12px] text-muted-foreground">Siden står altid i bunden af alle sider.</span></span>
        <Switch checked={page.inMenu} onCheckedChange={(inMenu) => onChange((p) => ({ ...p, inMenu }))} />
      </label>
      <div className="space-y-3 border-t border-border pt-5">
        <div className="text-[14px] font-semibold">Google</div>
        <F label="Titel"><Input value={page.seo.title} onChange={(e) => onChange((p) => ({ ...p, seo: { ...p.seo, title: e.target.value } }))} /><Count n={page.seo.title.length} max={60} /></F>
        <F label="Beskrivelse"><Textarea rows={3} value={page.seo.description} onChange={(e) => onChange((p) => ({ ...p, seo: { ...p.seo, description: e.target.value } }))} /><Count n={page.seo.description.length} max={155} /></F>
      </div>
      <Button variant="ghost" className="w-full text-destructive hover:bg-destructive/10 hover:text-destructive" onClick={onDelete}><Trash2 className="h-4 w-4" /> Slet siden</Button>
    </div>
  );
}

function AddBlock({ onAdd }: { onAdd: (type: BlockType) => void }) {
  return (
    <div className="grid grid-cols-2 gap-2">
      {BLOCK_TYPES.map((type) => (
        <button key={type} type="button" onClick={() => onAdd(type)} className="rounded-xl border border-border p-3 text-left transition hover:border-primary hover:bg-primary/5">
          <div className="text-[14px] font-semibold">{BLOCK_INFO[type].label}</div>
          <div className="text-[12px] text-muted-foreground">{BLOCK_INFO[type].text}</div>
        </button>
      ))}
    </div>
  );
}

// The fields of one block on an extra page (all of them can also be typed right on the page).
function BlockFields({ block: b, index, count, onChange, onMove, onDelete }: { block: PageBlock; index: number; count: number; onChange: (b: PageBlock) => void; onMove: (d: -1 | 1) => void; onDelete: () => void }) {
  const set = (patch: Record<string, unknown>) => onChange({ ...b, ...patch } as PageBlock);
  const text = (k: string, label: string, rows = 0, placeholder = "") => (
    <F label={label}>
      {rows ? <Textarea rows={rows} value={(b as Record<string, unknown>)[k] as string} placeholder={placeholder} onChange={(e) => set({ [k]: e.target.value })} /> : <Input value={(b as Record<string, unknown>)[k] as string} placeholder={placeholder} onChange={(e) => set({ [k]: e.target.value })} />}
    </F>
  );
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 rounded-xl border border-border p-3 text-[14px]">
        <span className="flex-1 text-muted-foreground">Blok {index + 1} af {count}</span>
        <IconBtn label="Flyt op" disabled={index === 0} onClick={() => onMove(-1)}><ArrowUp className="h-4 w-4" /></IconBtn>
        <IconBtn label="Flyt ned" disabled={index === count - 1} onClick={() => onMove(1)}><ArrowDown className="h-4 w-4" /></IconBtn>
      </div>
      {b.type === "hero" && (
        <>
          {text("tag", "Lille mærke")}
          <Two value={b} onChange={(v) => set(v)} label="Overskrift" />
          {text("text", "Tekst", 3)}
        </>
      )}
      {b.type === "text" && (
        <>
          {text("heading", "Overskrift")}
          {text("body", "Tekst", 10, "Skriv teksten. En tom linje giver nyt afsnit.")}
        </>
      )}
      {b.type === "imageText" && (
        <>
          <F label="Billede"><ImagePicker value={b.image} photo onChange={(image) => set({ image })} upload={uploadImage} /></F>
          <label className="flex items-center justify-between text-[14px]">Billedet til højre <Switch checked={b.imageRight} onCheckedChange={(imageRight) => set({ imageRight })} /></label>
          {text("heading", "Overskrift")}
          {text("body", "Tekst", 6)}
        </>
      )}
      {b.type === "cards" && (
        <>
          {text("tag", "Lille mærke")}
          {text("heading", "Overskrift")}
          <Items
            items={b.items}
            max={9}
            onChange={(items) => set({ items })}
            fresh={{ icon: "sparkles" as const, title: "", text: "" }}
            addLabel="Tilføj kort"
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
      )}
      {b.type === "quotes" && (
        <>
          <p className="rounded-lg bg-secondary/60 p-3 text-[13px]">Kun rigtige udtalelser fra rigtige kunder, som har sagt ja til at blive citeret.</p>
          {text("heading", "Overskrift")}
          <Items
            items={b.items}
            max={12}
            onChange={(items) => set({ items })}
            fresh={{ quote: "", name: "", role: "", image: "" }}
            addLabel="Tilføj udtalelse"
            render={(it, up) => (
              <>
                <Textarea rows={3} value={it.quote} onChange={(e) => up({ quote: e.target.value })} placeholder="Hvad sagde kunden?" />
                <div className="grid grid-cols-2 gap-2">
                  <Input value={it.name} onChange={(e) => up({ name: e.target.value })} placeholder="Navn" />
                  <Input value={it.role} onChange={(e) => up({ role: e.target.value })} placeholder="Virksomhed" />
                </div>
                <ImagePicker value={it.image} photo emptyHint="Valgfrit: et portræt." onChange={(image) => up({ image })} upload={uploadImage} />
              </>
            )}
          />
        </>
      )}
      {b.type === "faq" && (
        <>
          {text("heading", "Overskrift")}
          <Items
            items={b.items}
            max={12}
            onChange={(items) => set({ items })}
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
      )}
      {b.type === "cta" && (
        <>
          <Two value={b} onChange={(v) => set(v)} label="Overskrift" />
          {text("text", "Tekst")}
          {text("button", "Knap (fører til Opret hjemmeside)")}
        </>
      )}
      <Button variant="ghost" className="w-full text-destructive hover:bg-destructive/10 hover:text-destructive" onClick={onDelete}><Trash2 className="h-4 w-4" /> Slet blokken</Button>
    </div>
  );
}

// The real front page at a real width, scaled to fit.
function Preview({ frame, src, width }: { frame: React.RefObject<HTMLIFrameElement | null>; src: string; width: number }) {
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
        <iframe ref={frame} src={src} title="Forhåndsvisning" className="h-full w-full" />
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
