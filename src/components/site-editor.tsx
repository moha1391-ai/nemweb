// The site editor. One panel on the left (Indhold, Design, Indstillinger), the page in
// the middle at its real width, global actions in the top bar. On phones the panel
// becomes a sheet from the bottom. Used for browser drafts (/editor) and for saved
// sites in the customer portal.
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AlertTriangle, ArrowDown, ArrowUp, Check, Copy, LayoutList, Monitor, Paintbrush, Redo2, Settings2, Smartphone, Sparkles, Tablet, Trash2, Undo2, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { SiteRenderer } from "@/components/site-renderer";
import { type UploadImage } from "@/components/image-picker";
import { StockContext, type PickedPhoto } from "@/components/stock-picker";
import { ScaledCanvas } from "@/components/editor/scaled-canvas";
import { DesignPanel } from "@/components/editor/design-panel";
import { SECTION_INFO, SectionEditor, SectionList } from "@/components/editor/content-panel";
import { SettingsPanel, type CheckSlug } from "@/components/editor/settings-panel";
import { blobToDataUrl, compressImage } from "@/lib/image";
import { areaHref } from "@/lib/areas";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { PLANS, type Plan } from "@/lib/plans";
import { type Review, applyInstruction, designInput, findService, fixPhotoSlots, serviceSlug, generateSections, rewriteText, missingContent, recommendPages, uid, type Section, type SectionType, type Site, type WizardData } from "@/lib/site";
import type { Design } from "@/lib/design/dna";
import { NEUTRAL_PERSONA } from "@/lib/design/persona";

const DEVICES = {
  desktop: { width: 1280, icon: Monitor, label: "Computer" },
  tablet: { width: 820, icon: Tablet, label: "Tablet" },
  mobile: { width: 390, icon: Smartphone, label: "Mobil" },
} as const;
type Device = keyof typeof DEVICES;
type Tab = "content" | "design" | "settings";
const TABS: { id: Tab; label: string; icon: typeof LayoutList }[] = [
  { id: "content", label: "Indhold", icon: LayoutList },
  { id: "design", label: "Design", icon: Paintbrush },
  { id: "settings", label: "Indstillinger", icon: Settings2 },
];

export interface SiteEditorProps {
  initial: Site;
  // Called (debounced) with every change.
  save: (site: Site) => void | Promise<void>;
  // Portal: asks the server to send the site for publishing (checks the plan first).
  requestPublish?: (() => Promise<{ ok: true } | { ok: false; error: string; reason?: "verify" | "limit" | undefined }>) | undefined;
  // Where to start: a panel, and a section (by type) to open, e.g. from the portal's home page.
  initialPanel?: "content" | "design" | "settings" | undefined;
  initialSection?: string | undefined;
  // Portal with AI on: writes a new heading and text for a section.
  aiRewrite?: ((s: Section) => Promise<{ ok: true; text: { heading: string; body: string } } | { ok: false; error: string }>) | undefined;
  checkSlug?: CheckSlug | undefined;
  // Designs of the customer's other sites in the same industry; new styles avoid them.
  others: Design[];
  back: ReactNode;
  // Stores a picked photo and returns its URL. Defaults to a compressed data URL kept
  // inside the site (drafts in the browser); the portal uploads to the server instead.
  uploadImage?: UploadImage;
  // Portal: reviews come from the database and are managed on their own page.
  reviews?: Review[];
  reviewsLink?: ReactNode;
  // Prices as configured by the admin.
  plans?: Plan[];
  // "draft": a browser draft, publishing starts with creating an account.
  mode?: "draft" | "portal";
  // The Unsplash photo bank is configured on the server.
  stock?: boolean;
}

const draftUpload: UploadImage = async (file) => {
  const { blob } = await compressImage(file, 1200, 0.78);
  return blobToDataUrl(blob);
};

const isDesktopScreen = () => typeof window !== "undefined" && window.matchMedia("(min-width: 1024px)").matches;

export function SiteEditor({ initial, save, requestPublish, aiRewrite, checkSlug, initialPanel, initialSection, others, back, uploadImage = draftUpload, reviews, reviewsLink, plans = PLANS, mode = "portal", stock = false }: SiteEditorProps) {
  // Older sites get one photo field per picture slot before the first edit (see fixPhotoSlots).
  const [site, setSite] = useState<Site>(() => fixPhotoSlots(initial));
  const [past, setPast] = useState<Site[]>([]);
  const [future, setFuture] = useState<Site[]>([]);
  // "images" opens the gallery, or the top section's image when there is no gallery.
  const [sel, setSel] = useState<string | undefined>(() => {
    if (!initialSection) return undefined;
    const all = fixPhotoSlots(initial).sections;
    const types = initialSection === "images" ? ["gallery", "hero"] : [initialSection];
    return types.map((t) => all.find((x) => x.type === t)?.id).find(Boolean);
  });
  const [tab, setTab] = useState<Tab>(initialPanel ?? "content");
  const [device, setDevice] = useState<Device>("desktop");
  const [sheet, setSheet] = useState(false);
  const [saved, setSaved] = useState<"saved" | "saving" | "error">("saved");
  const [publish, setPublish] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // Phones use the mobile view (the device switch is hidden there); a 1280 px page
  // would be unreadably small. Follows the window if it is resized.
  useEffect(() => {
    const wide = window.matchMedia("(min-width: 768px)");
    const sync = () => { if (!wide.matches) setDevice("mobile"); };
    sync();
    wide.addEventListener("change", sync);
    return () => wide.removeEventListener("change", sync);
  }, []);

  // Saves run one at a time, in order, so an older save can never land after a newer one.
  // Typing is saved 600 ms after the last change; undo, redo and leaving the editor save at once.
  const saveRef = useRef(save);
  saveRef.current = save;
  const chain = useRef<Promise<void>>(Promise.resolve());
  const pending = useRef<Site | null>(null);
  const store = useCallback((s: Site) => {
    chain.current = chain.current.then(async () => {
      try {
        await saveRef.current(s);
        if (!pending.current) setSaved("saved");
      } catch {
        setSaved("error");
      }
    });
  }, []);
  const flush = useCallback(() => {
    clearTimeout(timer.current);
    const s = pending.current;
    pending.current = null;
    if (s) store(s);
  }, [store]);

  const update = useCallback((fn: (s: Site) => Site) => {
    setSite((cur) => {
      const next = { ...fn(structuredClone(cur)), updatedAt: Date.now() };
      setPast((p) => [...p.slice(-49), cur]);
      setFuture([]);
      setSaved("saving");
      pending.current = next;
      clearTimeout(timer.current);
      timer.current = setTimeout(flush, 600);
      return next;
    });
  }, [flush]);
  const persist = (s: Site) => {
    clearTimeout(timer.current);
    pending.current = null;
    setSaved("saving");
    store(s);
  };
  // Save what is waiting when the editor closes, and warn before closing the tab mid-save.
  useEffect(() => flush, [flush]);
  useEffect(() => {
    if (saved !== "saving") return;
    const warn = (e: BeforeUnloadEvent) => {
      flush();
      e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [saved, flush]);
  const undo = () => { if (!past.length) return; const prev = past[past.length - 1]!; setFuture((f) => [site, ...f]); setPast((p) => p.slice(0, -1)); setSite(prev); persist(prev); };
  const redo = () => { if (!future.length) return; const nx = future[0]!; setPast((p) => [...p, site]); setFuture((f) => f.slice(1)); setSite(nx); persist(nx); };
  // Toasts offer "Fortryd" after anything that removes or replaces content.
  const undoRef = useRef(undo);
  undoRef.current = undo;
  const undoable = (message: string) => toast(message, { action: { label: "Fortryd", onClick: () => undoRef.current() } });

  // Ctrl/Cmd+Z and Ctrl/Cmd+Shift+Z, except while typing.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== "z") return;
      if ((e.target as HTMLElement | null)?.closest("input, textarea, [contenteditable]")) return;
      e.preventDefault();
      if (e.shiftKey) redo();
      else undo();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const section = site.sections.find((s) => s.id === sel);
  const asWizard = (pages: string[]): WizardData => ({ business: site.business, goals: site.goals, persona: NEUTRAL_PERSONA, mode: "any", primary: "", audience: site.audience, pages });
  const input = useMemo(() => designInput({ ...asWizard([]), primary: "" }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [site.business.industry]);
  const missing = missingContent(site, { reviews: reviews?.length, accountEmail: mode === "portal" });

  const patchSection = (id: string, patch: Partial<Section>) => update((s) => ({ ...s, sections: s.sections.map((x) => (x.id === id ? { ...x, ...patch } : x)) }));
  const move = (id: string, dir: -1 | 1) => update((s) => { const i = s.sections.findIndex((x) => x.id === id); const j = i + dir; if (i < 0 || j < 0 || j >= s.sections.length) return s; const a = [...s.sections]; [a[i], a[j]] = [a[j]!, a[i]!]; return { ...s, sections: a }; });
  const duplicate = (id: string) => {
    const copyId = uid();
    update((s) => { const i = s.sections.findIndex((x) => x.id === id); const a = [...s.sections]; a.splice(i + 1, 0, { ...structuredClone(s.sections[i]!), id: copyId }); return { ...s, sections: a }; });
    setSel(copyId);
    toast("Sektionen er kopieret.");
  };
  const remove = (id: string) => {
    const label = SECTION_INFO[site.sections.find((x) => x.id === id)?.type ?? "hero"].label;
    update((s) => ({ ...s, sections: s.sections.filter((x) => x.id !== id) }));
    if (sel === id) setSel(undefined);
    undoable(`${label} er slettet.`);
  };
  const add = (type: SectionType) => {
    const pages = Array.from(new Set([...recommendPages(site.business.industry, site.goals), "Galleri", "Udtalelser", "Priser", "Kontakt"]));
    const fresh = generateSections(asWizard(pages), site.theme.seed).find((x) => x.type === type);
    const ns: Section = fresh ? { ...fresh, id: uid() } : { id: uid(), type, heading: SECTION_INFO[type].label, body: "" };
    // New sections go before the contact section, which normally ends the page.
    update((s) => {
      const at = s.sections.findIndex((x) => x.type === "contact");
      const a = [...s.sections];
      a.splice(at < 0 || type === "contact" ? a.length : at, 0, ns);
      return { ...s, sections: a };
    });
    setSel(ns.id);
  };
  const [rewriting, setRewriting] = useState(false);
  // A service's own page shown in the canvas, or the front page. Kept by position, not by
  // slug, so the page stays open while the service is renamed.
  const [serviceIdx, setServiceIdx] = useState<number | null>(null);
  const serviceItems = site.sections.find((x) => x.type === "services")?.items ?? [];
  const openService = serviceIdx !== null ? serviceItems[serviceIdx] : undefined;
  const servicePage = openService ? serviceSlug(openService.title) : null;
  const setServicePage = (slug: string | null) => {
    const found = slug ? findService(site, slug) : undefined;
    setServiceIdx(found ? serviceItems.indexOf(found) : null);
  };
  const rewrite = async (id: string) => {
    const cur = site.sections.find((x) => x.id === id);
    if (!cur) return;
    if (aiRewrite) {
      setRewriting(true);
      const res = await aiRewrite(cur).catch(() => ({ ok: false as const, error: "Teksten kunne ikke skrives lige nu." }));
      setRewriting(false);
      if (res.ok) {
        patchSection(id, res.text);
        undoable("Sektionen har fået ny tekst.");
        return;
      }
      // Without AI the fixed wordings still give a new text.
      toast.error(res.error);
    }
    patchSection(id, rewriteText(cur, site));
    undoable("Sektionen har fået ny tekst.");
  };

  const select = (id: string | undefined) => {
    setSel(id);
    if (id) {
      setTab("content");
      if (!isDesktopScreen()) setSheet(true);
    }
  };

  const tools = (s: Section, i: number) => (
    <div className="flex items-center gap-0.5 rounded-full border border-border bg-card p-1 font-sans text-foreground shadow-card">
      <span className="px-2 text-xs font-semibold">{SECTION_INFO[s.type].label}</span>
      <ToolBtn label="Flyt op" disabled={i === 0} onClick={() => move(s.id, -1)}><ArrowUp className="h-3.5 w-3.5" /></ToolBtn>
      <ToolBtn label="Flyt ned" disabled={i === site.sections.length - 1} onClick={() => move(s.id, 1)}><ArrowDown className="h-3.5 w-3.5" /></ToolBtn>
      <ToolBtn label="Kopiér" onClick={() => duplicate(s.id)}><Copy className="h-3.5 w-3.5" /></ToolBtn>
      <ToolBtn label="Slet" onClick={() => remove(s.id)}><Trash2 className="h-3.5 w-3.5" /></ToolBtn>
    </div>
  );

  const panel = (
    <>
      {tab === "content" &&
        (section ? (
          <SectionEditor
            site={site}
            section={section}
            update={update}
            patch={(p) => patchSection(section.id, p)}
            upload={uploadImage}
            reviews={reviews}
            reviewsLink={reviewsLink}
            onBack={() => setSel(undefined)}
            onMove={(d) => move(section.id, d)}
            onDuplicate={() => duplicate(section.id)}
            onDelete={() => remove(section.id)}
            onRewrite={() => void rewrite(section.id)}
            onOpenPage={(slug) => setServicePage(slug)}
            rewriting={rewriting}
            onOpenSettings={() => setTab("settings")}
          />
        ) : (
          <SectionList site={site} onOpen={select} onMove={move} onAdd={add} />
        ))}
      {tab === "design" && <DesignPanel site={site} update={update} input={input} others={others} />}
      {tab === "settings" && <SettingsPanel site={site} update={update} upload={uploadImage} checkSlug={checkSlug} />}
    </>
  );

  const tabBar = (
    <div className="grid grid-cols-3 gap-1 rounded-xl bg-secondary p-1" role="tablist">
      {TABS.map((t) => (
        <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)} className={`flex items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-[13px] font-semibold transition ${tab === t.id ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>
          <t.icon className="h-4 w-4" /> {t.label}
        </button>
      ))}
    </div>
  );

  const stockSettings = useMemo(
    () => ({ enabled: stock, industry: site.business.industry, onPicked: (photos: PickedPhoto[]) => update((s) => ({ ...s, credits: { ...s.credits, ...Object.fromEntries(photos.map((p) => [p.url, p.credit])) } })) }),
    [stock, site.business.industry, update],
  );

  return (
    <StockContext.Provider value={stockSettings}>
    <div className="flex h-[100dvh] flex-col bg-muted">
      {/* Top bar: everything that concerns the whole site. */}
      <header className="flex h-14 shrink-0 items-center justify-between gap-2 border-b border-border bg-card px-2 sm:px-3">
        <div className="flex min-w-0 items-center gap-1.5">
          {back}
          <span className="truncate font-display font-bold">{site.business.name}</span>
          {/* On phones only the icon shows (an error is always spelled out). */}
          <span role="status" aria-live="polite" title={saved === "saved" ? "Gemt" : saved === "error" ? "Kunne ikke gemme" : "Gemmer"} className={`flex shrink-0 items-center gap-1 text-xs ${saved === "error" ? "text-destructive" : "text-muted-foreground"}`}>
            {saved === "saved" ? <><Check className="h-3.5 w-3.5" /><span className="sr-only sm:not-sr-only">Gemt</span></> : saved === "error" ? <><AlertTriangle className="h-3.5 w-3.5" />Kunne ikke gemme</> : <><Loader2 className="h-3.5 w-3.5 animate-spin" /><span className="sr-only sm:not-sr-only">Gemmer…</span></>}
          </span>
        </div>
        <div className="hidden rounded-lg bg-secondary p-0.5 md:flex" role="radiogroup" aria-label="Vis siden som">
          {(Object.keys(DEVICES) as Device[]).map((k) => { const D = DEVICES[k]; return (
            <button key={k} type="button" role="radio" aria-checked={device === k} onClick={() => setDevice(k)} className={`flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold ${device === k ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>
              <D.icon className="h-4 w-4" /><span className="hidden xl:inline">{D.label}</span>
            </button>
          ); })}
        </div>
        <div className="flex shrink-0 items-center gap-0.5">
          <Button variant="ghost" size="icon" onClick={undo} disabled={!past.length} aria-label="Fortryd" title="Fortryd (Ctrl+Z)"><Undo2 className="h-4 w-4" /></Button>
          <Button variant="ghost" size="icon" onClick={redo} disabled={!future.length} aria-label="Gentag" title="Gentag"><Redo2 className="h-4 w-4" /></Button>
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="ghost" size="sm" aria-label="Assistent"><Sparkles className="h-4 w-4" /><span className="hidden sm:inline">Assistent</span></Button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-80">
              <Assistant onApply={(text) => { let res: string[] = []; update((s) => { const r = applyInstruction(s, text); res = r.applied; return r.site; }); return res; }} />
            </PopoverContent>
          </Popover>
          <Button size="sm" onClick={() => setPublish(true)} className="ml-1">Udgiv</Button>
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        {/* The one panel (computer and large tablets). */}
        <aside className="hidden w-[360px] shrink-0 flex-col border-r border-border bg-card lg:flex">
          <div className="border-b border-border p-3">{tabBar}</div>
          <div className="min-h-0 flex-1 overflow-y-auto p-4">{panel}</div>
        </aside>

        {/* The page, at the chosen device width. */}
        <main className="min-w-0 flex-1 overflow-y-auto p-3 pb-24 sm:p-6 lg:pb-6" onClick={(e) => { if (e.target === e.currentTarget) setSel(undefined); }}>
          {servicePage && (
            <div className="mx-auto mb-3 flex max-w-3xl flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-card px-4 py-2.5 text-sm shadow-card">
              <span>Du ser undersiden for <strong>{openService?.title}</strong>. Teksterne retter du under Ydelser.</span>
              <Button size="sm" variant="outline" onClick={() => setServicePage(null)}>Tilbage til forsiden</Button>
            </div>
          )}
          <ScaledCanvas width={DEVICES[device].width}>
            {servicePage ? (
              // A service page is made from the services section, so a click there opens it.
              <SiteRenderer site={site} reviews={reviews} page={servicePage} onOpenPage={setServicePage} onSelect={() => { const id = site.sections.find((x) => x.type === "services")?.id; if (id) select(id); }} compact={device === "mobile"} />
            ) : (
              <SiteRenderer site={site} reviews={reviews} selectedId={sel} onSelect={select} onOpenPage={setServicePage} onEditText={patchSection} compact={device === "mobile"} sectionTools={tools} />
            )}
          </ScaledCanvas>
        </main>
      </div>

      {/* Phones and small tablets: the panel opens as a sheet. */}
      <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-3 gap-1 border-t border-border bg-card p-2 lg:hidden">
        {TABS.map((t) => (
          <button key={t.id} type="button" onClick={() => { setTab(t.id); setSheet(true); }} className="flex flex-col items-center gap-0.5 rounded-lg py-1.5 text-[11px] font-semibold text-muted-foreground hover:bg-secondary hover:text-foreground">
            <t.icon className="h-5 w-5" /> {t.label}
          </button>
        ))}
      </nav>
      <Sheet open={sheet} onOpenChange={setSheet}>
        <SheetContent side="bottom" className="max-h-[80dvh] overflow-y-auto rounded-t-2xl p-4 lg:hidden">
          <SheetHeader className="sr-only"><SheetTitle>Rediger</SheetTitle></SheetHeader>
          <div className="mb-4 pr-8">{tabBar}</div>
          {panel}
        </SheetContent>
      </Sheet>

      <PublishDialog open={publish} onOpenChange={setPublish} site={site} missing={missing} plans={plans} mode={mode} onSubmit={async () => {
        if (requestPublish) {
          // The last edits must be saved before the site is sent.
          flush();
          await chain.current;
          const res = await requestPublish().catch(() => ({ ok: false as const, error: "Siden kunne ikke sendes. Prøv igen." }));
          if (!res.ok) return res;
        }
        update((s) => ({ ...s, status: "published-pending" }));
        setPublish(false);
        toast.success("Tak! Vi gennemgår siden og giver besked, når den er live.");
        return { ok: true as const };
      }} />
    </div>
    </StockContext.Provider>
  );
}

function ToolBtn({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: ReactNode }) {
  return (
    <button type="button" aria-label={label} title={label} disabled={disabled} onClick={onClick} className="grid h-7 w-7 place-items-center rounded-full hover:bg-secondary disabled:opacity-30">
      {children}
    </button>
  );
}

type PublishResult = { ok: true } | { ok: false; error: string; reason?: "verify" | "limit" | undefined };

function PublishDialog({ open, onOpenChange, site, missing, plans, mode, onSubmit }: { open: boolean; onOpenChange: (o: boolean) => void; site: Site; missing: string[]; plans: Plan[]; mode: "draft" | "portal"; onSubmit: () => Promise<PublishResult> }) {
  const pending = site.status === "published-pending";
  const live = site.status === "published";
  const cheapest = Math.min(...plans.map((p) => p.monthly));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Extract<PublishResult, { ok: false }> | null>(null);
  useEffect(() => { if (open) setError(null); }, [open]);
  const send = async () => {
    setBusy(true);
    const res = await onSubmit();
    setBusy(false);
    setError(res.ok ? null : res);
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{live ? "Siden er live" : pending ? "Sendt til udgivelse" : "Klar til at gå live?"}</DialogTitle>
          <DialogDescription>{live ? "Ændringer, du laver, gemmes og vises på siden med det samme." : pending ? "Vi gennemgår siden nu." : "Et sidste tjek, før siden bliver offentlig."}</DialogDescription>
        </DialogHeader>
        <ul className="space-y-2 text-sm">
          <li className="flex gap-2"><Check className="h-4 w-4 shrink-0 text-primary" />Adresse: <b>{site.seo.slug}.nemweb.dk</b></li>
          {site.seo.title && site.seo.description ? (
            <li className="flex gap-2"><Check className="h-4 w-4 shrink-0 text-primary" />Titel og beskrivelse til Google er udfyldt</li>
          ) : (
            <li className="flex gap-2 text-amber-700"><AlertTriangle className="h-4 w-4 shrink-0" />Udfyld titel og beskrivelse under Indstillinger</li>
          )}
          {mode === "portal" && (
            <li className="flex gap-2"><Check className="h-4 w-4 shrink-0 text-primary" />Beskeder fra kontaktformularen sendes til din login-mail</li>
          )}
          {missing.map((m) => (
            <li key={m} className="flex gap-2 text-amber-700"><AlertTriangle className="h-4 w-4 shrink-0" />{m}</li>
          ))}
        </ul>
        {mode === "draft" ? (
          <>
            <p className="rounded-xl bg-secondary p-3 text-sm">Opret en gratis konto for at gemme siden sikkert og sende den til udgivelse. Siden flytter med over på din konto. Abonnement fra {cheapest} kr./md. (ekskl. moms), når siden går live.</p>
            <Button asChild><a href={areaHref("portal", "/opret-konto")}>Opret gratis konto</a></Button>
          </>
        ) : live || pending ? (
          <p className="rounded-xl bg-secondary p-3 text-sm">{live ? "Din side kan ses af alle. Vi får besked, når du retter i den." : "Vi gennemgår siden og giver besked på mail, når den er live. Du kan roligt fortsætte med at rette."}</p>
        ) : (
          <>
            <p className="rounded-xl bg-secondary p-3 text-sm">Vi gennemgår siden, inden den går live, og kontakter dig om abonnement (fra {cheapest} kr./md. ekskl. moms) og eget domæne.</p>
            {error && (
              <div className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive" role="alert">
                {error.error}
                {error.reason === "limit" && <a href={areaHref("portal", "/abonnement")} className="mt-2 block font-semibold underline">Se planer</a>}
                {error.reason === "verify" && <a href={areaHref("portal", "/profil")} className="mt-2 block font-semibold underline">Send linket igen</a>}
              </div>
            )}
            <Button onClick={() => void send()} disabled={busy}>{busy ? <><Loader2 className="h-4 w-4 animate-spin" /> Sender…</> : "Send til udgivelse"}</Button>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

function Assistant({ onApply }: { onApply: (t: string) => string[] }) {
  const [text, setText] = useState("");
  const [log, setLog] = useState<{ q: string; a: string }[]>([]);
  const send = () => {
    if (!text.trim()) return;
    const applied = onApply(text);
    setLog((l) => [...l, { q: text, a: applied.length ? applied.join(". ") + "." : "Det kan jeg ikke endnu. Prøv fx: “mørkere farver”, “mere moderne”, “brug grøn” eller “kortere tekster”." }]);
    setText("");
  };
  return (
    <div className="space-y-3">
      <div>
        <div className="font-semibold">Assistent</div>
        <p className="text-xs text-muted-foreground">Skriv, hvad du vil ændre, på almindeligt dansk.</p>
      </div>
      {log.length > 0 && (
        <div className="max-h-56 space-y-2 overflow-y-auto">
          {log.map((m, i) => (
            <div key={i} className="space-y-1 text-sm">
              <div className="ml-6 rounded-lg bg-primary px-3 py-2 text-primary-foreground">{m.q}</div>
              <div className="mr-6 rounded-lg bg-secondary px-3 py-2">{m.a}</div>
            </div>
          ))}
        </div>
      )}
      <Textarea rows={3} value={text} onChange={(e) => setText(e.target.value)} placeholder="Fx: brug mørkere farver og kortere tekster" onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }} />
      <Button className="w-full" onClick={send}><Sparkles className="h-4 w-4" /> Udfør</Button>
    </div>
  );
}
