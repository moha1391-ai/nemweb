// The site editor: section list, live preview and content/design/SEO/assistant panels.
// Used for anonymous drafts (/editor) and for saved sites in the customer portal.
import { useCallback, useRef, useState, type ReactNode } from "react";
import { AlertTriangle, ArrowDown, ArrowLeft, ArrowUp, Check, Dices, Monitor, Plus, Redo2, Smartphone, Sparkles, Tablet, Trash2, Undo2, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { SiteRenderer } from "@/components/site-renderer";
import { GalleryPicker, ImagePicker, type UploadImage } from "@/components/image-picker";
import { blobToDataUrl, compressImage } from "@/lib/image";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { PLANS } from "@/lib/plans";
import { type Review, applyInstruction, designInput, generateSections, missingContent, recommendPages, uid, type Section, type SectionType, type Site, type WizardData } from "@/lib/site";
import { ELEVATION_LABELS, HERO_LABELS, REVIEWS_LABELS, SERVICES_LABELS, minDistance, remixDesign, type Design, type RemixTarget } from "@/lib/design/dna";
import { NEUTRAL_PERSONA } from "@/lib/design/persona";
import { FONTS, type FontId } from "@/lib/design/fonts";
import { PALETTES } from "@/lib/design/palette";
import { ART_STYLES, artDataUri, type ArtStyle } from "@/lib/design/art";

const LABELS: Record<SectionType, string> = { hero: "Topsektion", services: "Ydelser", about: "Om os", gallery: "Galleri", testimonials: "Udtalelser", pricing: "Priser", cta: "Opfordring", contact: "Kontakt" };
const REMIX: [RemixTarget, string][] = [
  ["heroLayout", "Topsektion"],
  ["servicesLayout", "Ydelser"],
  ["font", "Skrift"],
  ["palette", "Farvestil"],
  ["hue", "Farvenuance"],
  ["art", "Grafik"],
  ["shape", "Former"],
  ["elevation", "Kort-stil"],
  ["reviewsLayout", "Anmeldelser"],
];
const DEVICES = { desktop: { w: "100%", icon: Monitor }, tablet: { w: "820px", icon: Tablet }, mobile: { w: "390px", icon: Smartphone } } as const;

export interface SiteEditorProps {
  initial: Site;
  // Called (debounced) with every change.
  save: (site: Site) => void | Promise<void>;
  // Designs of the customer's other sites in the same industry, for the uniqueness score.
  others: Design[];
  back: ReactNode;
  // Stores a picked photo and returns its URL. Defaults to a compressed data URL kept
  // inside the site (drafts in the browser); the portal uploads to the server instead.
  uploadImage?: UploadImage;
  // Portal: reviews come from the database and are managed on their own page.
  reviews?: Review[];
  reviewsLink?: ReactNode;
}

const draftUpload: UploadImage = async (file) => {
  const { blob } = await compressImage(file, 1200, 0.78);
  return blobToDataUrl(blob);
};

export function SiteEditor({ initial, save, others: otherDesigns, back, uploadImage = draftUpload, reviews, reviewsLink }: SiteEditorProps) {
  const [site, setSite] = useState<Site>(initial);
  const [past, setPast] = useState<Site[]>([]);
  const [future, setFuture] = useState<Site[]>([]);
  const [sel, setSel] = useState<string | undefined>();
  const [device, setDevice] = useState<keyof typeof DEVICES>("desktop");
  const [saved, setSaved] = useState<"saved" | "saving" | "error">("saved");
  const [publish, setPublish] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const store = useCallback(
    async (s: Site) => {
      try {
        await save(s);
        setSaved("saved");
      } catch {
        setSaved("error");
      }
    },
    [save],
  );

  const update = useCallback((fn: (s: Site) => Site) => {
    setSite((cur) => {
      const next = { ...fn(structuredClone(cur)), updatedAt: Date.now() };
      setPast((p) => [...p.slice(-49), cur]);
      setFuture([]);
      setSaved("saving");
      clearTimeout(timer.current);
      timer.current = setTimeout(() => void store(next), 600);
      return next;
    });
  }, [store]);
  const persist = (s: Site) => void store(s);
  const undo = () => { if (!past.length) return; const prev = past[past.length - 1]!; setFuture((f) => [site, ...f]); setPast((p) => p.slice(0, -1)); setSite(prev); persist(prev); };
  const redo = () => { if (!future.length) return; const nx = future[0]!; setPast((p) => [...p, site]); setFuture((f) => f.slice(1)); setSite(nx); persist(nx); };

  const section = site.sections.find((s) => s.id === sel);
  const asWizard = (pages: string[]): WizardData => ({ business: site.business, goals: site.goals, persona: NEUTRAL_PERSONA, mode: "any", primary: "", audience: site.audience, pages });
  const others = otherDesigns;
  const uniqueness = Math.round(minDistance(site.theme, others) * 100);
  const remix = (target: RemixTarget) => update((s) => ({ ...s, theme: remixDesign(designInput({ ...asWizard([]), primary: "" }), s.theme, target, uid()) }));
  const missing = missingContent(site);
  const patchSection = (id: string | undefined, patch: Partial<Section>) => update((s) => ({ ...s, sections: s.sections.map((x) => (x.id === id ? { ...x, ...patch } : x)) }));
  const setSection = (patch: Partial<Section>) => patchSection(sel, patch);
  const move = (id: string, dir: -1 | 1) => update((s) => { const i = s.sections.findIndex((x) => x.id === id); const j = i + dir; if (j < 0 || j >= s.sections.length) return s; const a = [...s.sections]; [a[i], a[j]] = [a[j]!, a[i]!]; return { ...s, sections: a }; });
  const remove = (id: string) => { update((s) => ({ ...s, sections: s.sections.filter((x) => x.id !== id) })); if (sel === id) setSel(undefined); };
  const add = (type: SectionType) => {
    const pages = Array.from(new Set([...recommendPages(site.business.industry, site.goals), "Galleri", "Udtalelser", "Priser", "Kontakt"]));
    const fresh = generateSections(asWizard(pages), site.theme.seed).find((x) => x.type === type);
    const ns: Section = fresh ? { ...fresh, id: uid() } : { id: uid(), type, heading: LABELS[type], body: "" };
    update((s) => ({ ...s, sections: [...s.sections, ns] }));
    setSel(ns.id);
  };
  const regenerate = () => {
    if (!section) return;
    const alt = generateSections(asWizard(["Galleri", "Udtalelser", "Priser", "Kontakt"]), uid()).find((x) => x.type === section.type);
    if (alt) { setSection({ heading: alt.heading, body: alt.body, items: alt.items }); toast("Sektionen har fået et nyt tekstforslag."); }
  };

  return (
    <div className="flex h-screen flex-col bg-muted">
      {/* Toolbar */}
      <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-border bg-card px-3">
        <div className="flex items-center gap-2">
          {back}
          <span className="font-display font-bold">{site.business.name}</span>
          <span className={`hidden items-center gap-1 text-xs sm:flex ${saved === "error" ? "text-destructive" : "text-muted-foreground"}`}>{saved === "saved" ? <><Check className="h-3 w-3" /> Gemt</> : saved === "error" ? "Kunne ikke gemme – prøv igen" : "Gemmer…"}</span>
        </div>
        <div className="flex rounded-lg border border-border p-0.5">
          {(Object.keys(DEVICES) as (keyof typeof DEVICES)[]).map((k) => { const I = DEVICES[k].icon; return (
            <button key={k} onClick={() => setDevice(k)} aria-label={k} className={`rounded-md p-1.5 ${device === k ? "bg-secondary text-foreground" : "text-muted-foreground"}`}><I className="h-4 w-4" /></button>
          ); })}
        </div>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="sm" onClick={undo} disabled={!past.length} aria-label="Fortryd"><Undo2 className="h-4 w-4" /></Button>
          <Button variant="ghost" size="sm" onClick={redo} disabled={!future.length} aria-label="Gentag"><Redo2 className="h-4 w-4" /></Button>
          <Button size="sm" onClick={() => setPublish(true)}>Udgiv</Button>
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        {/* Left: sections */}
        <aside className="hidden w-60 shrink-0 overflow-y-auto border-r border-border bg-sidebar p-3 md:block">
          <div className="mb-2 px-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Sektioner</div>
          <ul className="space-y-1">
            {site.sections.map((s, i) => (
              <li key={s.id} className={`group flex items-center rounded-lg px-2 py-1.5 text-sm ${sel === s.id ? "bg-primary text-primary-foreground" : "hover:bg-secondary"}`}>
                <button className="flex-1 text-left" onClick={() => setSel(s.id)}>{LABELS[s.type]}</button>
                <span className="flex opacity-0 group-hover:opacity-100">
                  <button onClick={() => move(s.id, -1)} disabled={i === 0} aria-label="Flyt op"><ArrowUp className="h-3.5 w-3.5" /></button>
                  <button onClick={() => move(s.id, 1)} aria-label="Flyt ned"><ArrowDown className="h-3.5 w-3.5" /></button>
                  <button onClick={() => remove(s.id)} aria-label="Slet"><Trash2 className="ml-1 h-3.5 w-3.5" /></button>
                </span>
              </li>
            ))}
          </ul>
          <div className="mb-2 mt-6 px-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Tilføj sektion</div>
          <div className="flex flex-wrap gap-1 px-1">
            {(Object.keys(LABELS) as SectionType[]).map((t) => (
              <button key={t} onClick={() => add(t)} className="flex items-center gap-1 rounded-md border border-border bg-card px-2 py-1 text-xs hover:border-primary"><Plus className="h-3 w-3" />{LABELS[t]}</button>
            ))}
          </div>
          <div className="mb-2 mt-6 px-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Menu</div>
          {site.pages.map((p) => (
            <label key={p.id} className="flex items-center gap-2 px-2 py-1 text-sm">
              <input type="checkbox" checked={p.enabled} onChange={(e) => update((s) => ({ ...s, pages: s.pages.map((x) => (x.id === p.id ? { ...x, enabled: e.target.checked } : x)) }))} />
              {p.title}
            </label>
          ))}
        </aside>

        {/* Preview */}
        <main className="min-w-0 flex-1 overflow-y-auto p-4">
          <div className="mx-auto overflow-hidden rounded-xl bg-card shadow-card transition-all" style={{ maxWidth: DEVICES[device].w }}>
            <SiteRenderer site={site} reviews={reviews} selectedId={sel} onSelect={setSel} compact={device === "mobile"} />
          </div>
        </main>

        {/* Right panel */}
        <aside className="w-80 shrink-0 overflow-y-auto border-l border-border bg-card">
          <Tabs defaultValue="edit">
            <TabsList className="m-3 grid grid-cols-4">
              <TabsTrigger value="edit">Indhold</TabsTrigger>
              <TabsTrigger value="design">Design</TabsTrigger>
              <TabsTrigger value="seo">SEO</TabsTrigger>
              <TabsTrigger value="ai"><Sparkles className="h-3.5 w-3.5" /></TabsTrigger>
            </TabsList>
            <TabsContent value="edit" className="space-y-4 px-4 pb-6">
              {!section ? (
                <p className="rounded-lg bg-secondary p-4 text-sm text-muted-foreground">Klik på en sektion i forhåndsvisningen for at redigere den.</p>
              ) : (
                <>
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold">{LABELS[section.type]}</h3>
                    <Button size="sm" variant="outline" onClick={regenerate}><RefreshCw className="h-3.5 w-3.5" /> Nyt forslag</Button>
                  </div>
                  <F label="Overskrift"><Input value={section.heading} onChange={(e) => setSection({ heading: e.target.value })} /></F>
                  <F label="Tekst"><Textarea rows={4} value={section.body} onChange={(e) => setSection({ body: e.target.value })} /></F>
                  {section.ctaLabel !== undefined && <F label="Knaptekst"><Input value={section.ctaLabel} onChange={(e) => setSection({ ctaLabel: e.target.value })} /></F>}
                  {section.type === "gallery" ? (
                    <F label="Billeder">
                      <GalleryPicker images={section.images ?? (section.image ? [section.image] : [])} onChange={(images) => patchSection(section.id, { images, image: "" })} upload={uploadImage} />
                    </F>
                  ) : section.image !== undefined && (
                    <F label="Billede">
                      <ImagePicker value={section.image} fallback={artDataUri(site.theme.art, site.theme, `${site.theme.seed}|${section.type}|0`, 800, 450)} onChange={(image) => patchSection(section.id, { image })} upload={uploadImage} />
                    </F>
                  )}
                  {section.type === "testimonials" && reviews ? (
                    <div className="space-y-2 rounded-lg bg-secondary p-3 text-sm">
                      <p>{reviews.length ? `${reviews.length} anmeldelser vises på siden.` : "Ingen anmeldelser endnu."} Tilføj, ret og skjul dem under Anmeldelser. Udseendet vælger du under Design.</p>
                      {reviewsLink}
                    </div>
                  ) : section.items && (
                    <div className="space-y-3">
                      <Label>Punkter</Label>
                      {section.items.map((it, i) => (
                        <div key={i} className="space-y-2 rounded-lg border border-border p-3">
                          <Input value={it.title} onChange={(e) => setSection({ items: section.items!.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)) })} />
                          <Textarea rows={2} value={it.text} onChange={(e) => setSection({ items: section.items!.map((x, j) => (j === i ? { ...x, text: e.target.value } : x)) })} />
                          <button className="text-xs text-destructive" onClick={() => setSection({ items: section.items!.filter((_, j) => j !== i) })}>Fjern</button>
                        </div>
                      ))}
                      <Button size="sm" variant="outline" onClick={() => setSection({ items: [...section.items!, { title: "Nyt punkt", text: "Beskrivelse" }] })}><Plus className="h-3.5 w-3.5" /> Tilføj punkt</Button>
                    </div>
                  )}
                </>
              )}
            </TabsContent>
            <TabsContent value="design" className="space-y-5 px-4 pb-6">
              <div className="rounded-lg bg-secondary p-3 text-sm">
                <div className="flex items-center justify-between font-semibold">
                  <span>Unikhed</span>
                  <span>{others.length ? `${uniqueness} %` : "–"}</span>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  {others.length ? `Forskel fra den mest lignende af jeres ${others.length} andre sider i samme branche.` : "Ingen andre sider i samme branche at sammenligne med endnu."}
                </p>
              </div>
              <F label="Remix én ting ad gangen">
                <div className="grid grid-cols-2 gap-1.5">
                  {REMIX.map(([target, label]) => (
                    <Button key={target} size="sm" variant="outline" className="justify-start" onClick={() => remix(target)}><Dices className="h-3.5 w-3.5" /> {label}</Button>
                  ))}
                </div>
              </F>
              <F label="Topsektion">
                <Pick value={site.theme.heroLayout} options={HERO_LABELS} onChange={(v) => update((s) => ({ ...s, theme: { ...s.theme, heroLayout: v } }))} />
              </F>
              <F label="Anmeldelser">
                <Pick value={site.theme.reviewsLayout} options={REVIEWS_LABELS} onChange={(v) => update((s) => ({ ...s, theme: { ...s.theme, reviewsLayout: v } }))} />
              </F>
              <F label="Ydelser">
                <Pick value={site.theme.servicesLayout} options={SERVICES_LABELS} onChange={(v) => update((s) => ({ ...s, theme: { ...s.theme, servicesLayout: v } }))} />
              </F>
              <F label="Skrifttype">
                <Pick value={site.theme.font} options={Object.fromEntries(Object.entries(FONTS).map(([k, f]) => [k, f.label])) as Record<FontId, string>} onChange={(v) => update((s) => ({ ...s, theme: { ...s.theme, font: v } }))} />
              </F>
              <F label="Grafik">
                <Pick value={site.theme.art} options={ART_STYLES} onChange={(v: ArtStyle) => update((s) => ({ ...s, theme: { ...s.theme, art: v } }))} />
              </F>
              <F label="Kort-stil">
                <Pick value={site.theme.elevation} options={ELEVATION_LABELS} onChange={(v) => update((s) => ({ ...s, theme: { ...s.theme, elevation: v } }))} />
              </F>
              <div className="space-y-2">
                <Label>Farver <span className="font-normal text-muted-foreground">({PALETTES[site.theme.palette].label})</span></Label>
                {([["primary", "Hovedfarve"], ["background", "Baggrund"], ["foreground", "Tekst"], ["surface", "Flader"], ["accent2", "Sekundær"]] as const).map(([k, l]) => (
                  <div key={k} className="flex items-center justify-between">
                    <span className="text-sm">{l}</span>
                    <input type="color" value={site.theme[k]} onChange={(e) => update((s) => ({ ...s, theme: { ...s.theme, [k]: e.target.value } }))} className="h-8 w-12 cursor-pointer rounded" aria-label={l} />
                  </div>
                ))}
              </div>
              <F label={`Hjørner (${site.theme.radius}px)`}>
                <input type="range" min={0} max={32} value={site.theme.radius} onChange={(e) => update((s) => ({ ...s, theme: { ...s.theme, radius: +e.target.value } }))} className="w-full accent-primary" />
              </F>
              <div className="grid grid-cols-2 gap-3">
                <F label="Luft">
                  <Pick value={site.theme.density} options={{ airy: "Luftig", balanced: "Normal", compact: "Kompakt" }} onChange={(v) => update((s) => ({ ...s, theme: { ...s.theme, density: v } }))} />
                </F>
                <F label="Overskrifter">
                  <Pick value={site.theme.headCase} options={{ normal: "Normal", upper: "VERSALER" }} onChange={(v) => update((s) => ({ ...s, theme: { ...s.theme, headCase: v } }))} />
                </F>
              </div>
            </TabsContent>
            <TabsContent value="seo" className="space-y-4 px-4 pb-6">
              <F label="Sidetitel"><Input value={site.seo.title} onChange={(e) => update((s) => ({ ...s, seo: { ...s.seo, title: e.target.value } }))} /><Hint n={site.seo.title.length} max={60} /></F>
              <F label="Metabeskrivelse"><Textarea rows={3} value={site.seo.description} onChange={(e) => update((s) => ({ ...s, seo: { ...s.seo, description: e.target.value } }))} /><Hint n={site.seo.description.length} max={155} /></F>
              <F label="Adresse"><div className="flex items-center gap-1 text-sm"><Input value={site.seo.slug} onChange={(e) => update((s) => ({ ...s, seo: { ...s.seo, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "") } }))} /><span className="text-muted-foreground">.nemweb.dk</span></div></F>
              <div className="rounded-lg border border-border p-3">
                <div className="text-xs text-muted-foreground">Sådan kan den se ud i Google</div>
                <div className="mt-1 truncate text-sm text-primary">{site.seo.title}</div>
                <div className="text-xs text-muted-foreground">{site.seo.slug}.nemweb.dk</div>
                <div className="mt-1 line-clamp-2 text-xs">{site.seo.description}</div>
              </div>
            </TabsContent>
            <TabsContent value="ai" className="px-4 pb-6">
              <Assistant onApply={(text) => { let res: string[] = []; update((s) => { const r = applyInstruction(s, text); res = r.applied; return r.site; }); return res; }} />
            </TabsContent>
          </Tabs>
        </aside>
      </div>

      <Dialog open={publish} onOpenChange={setPublish}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Klar til at gå live?</DialogTitle>
            <DialogDescription>Gennemgå det sidste, før din side udgives.</DialogDescription>
          </DialogHeader>
          <ul className="space-y-2 text-sm">
            <li className="flex gap-2"><Check className="h-4 w-4 text-primary" />Adresse: <b>{site.seo.slug}.nemweb.dk</b></li>
            <li className="flex gap-2"><Check className="h-4 w-4 text-primary" />SEO-titel og beskrivelse udfyldt</li>
            <li className="flex gap-2"><Check className="h-4 w-4 text-primary" />Kontaktformular sender til {site.business.email || "(ingen e-mail angivet)"}</li>
            {missing.map((m) => (
              <li key={m} className="flex gap-2 text-amber-700 dark:text-amber-400"><AlertTriangle className="h-4 w-4 shrink-0" />{m}</li>
            ))}
          </ul>
          <div className="grid grid-cols-3 gap-2">
            {PLANS.map((p) => (
              <div key={p.id} className={`rounded-lg border p-3 text-center text-sm ${p.highlight ? "border-primary" : "border-border"}`}>
                <div className="font-semibold">{p.name}</div>
                <div className="text-muted-foreground">{p.yearlyPerMonth} kr./md.</div>
              </div>
            ))}
          </div>
          <p className="rounded-lg bg-accent/30 p-3 text-sm">
            Udgivelse og betaling er endnu ikke aktiveret. Din side er gemt som kladde og kan ikke ses offentligt endnu – vi giver besked, når du kan gå live og forbinde dit eget domæne.
          </p>
          <Button onClick={() => { update((s) => ({ ...s, status: "published-pending" })); setPublish(false); toast.success("Markeret klar til udgivelse"); }}>Markér som klar til udgivelse</Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Assistant({ onApply }: { onApply: (t: string) => string[] }) {
  const [text, setText] = useState("");
  const [log, setLog] = useState<{ q: string; a: string }[]>([]);
  const send = () => {
    if (!text.trim()) return;
    const applied = onApply(text);
    setLog((l) => [...l, { q: text, a: applied.length ? applied.join(". ") + "." : "Det kan jeg ikke endnu. Prøv fx: “mørkere farver”, “mere moderne”, “brug grøn”, “fremhæv vores døgnvagt” eller “kortere tekster”." }]);
    setText("");
  };
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">Skriv hvad du vil ændre på almindeligt dansk.</p>
      <div className="space-y-2">
        {log.map((m, i) => (
          <div key={i} className="space-y-1 text-sm">
            <div className="ml-6 rounded-lg bg-primary px-3 py-2 text-primary-foreground">{m.q}</div>
            <div className="mr-6 rounded-lg bg-secondary px-3 py-2">{m.a}</div>
          </div>
        ))}
      </div>
      <Textarea rows={3} value={text} onChange={(e) => setText(e.target.value)} placeholder="Gør siden mere moderne, brug mørkere farver og fremhæv vores døgnvagt" onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }} />
      <Button className="w-full" onClick={send}><Sparkles className="h-4 w-4" /> Udfør</Button>
      <p className="text-xs text-muted-foreground">Demo-assistent: forstår et udvalg af kommandoer. Fuld AI kobles på i næste fase.</p>
    </div>
  );
}

function F({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="space-y-1.5"><Label>{label}</Label>{children}</div>;
}
function Hint({ n, max }: { n: number; max: number }) {
  return <div className={`text-right text-xs ${n > max ? "text-destructive" : "text-muted-foreground"}`}>{n}/{max}</div>;
}
function Pick<T extends string>({ value, options, onChange }: { value: T; options: Record<T, string>; onChange: (v: T) => void }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value as T)} className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm">
      {(Object.entries(options) as [T, string][]).map(([k, l]) => (
        <option key={k} value={k}>{l}</option>
      ))}
    </select>
  );
}
