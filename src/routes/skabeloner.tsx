import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { MarketingShell } from "@/components/marketing-shell";
import { SiteRenderer } from "@/components/site-renderer";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { ScaledPreview } from "@/components/scaled-preview";
import { TEMPLATES, WIZARD_KEY, buildSite, designInput, recommendPages, type Template, type WizardData } from "@/lib/site";
import { getPublicConfig } from "@/functions/public";
import { applyOverride, isTemplateEnabled } from "@/lib/site";
import { NEUTRAL_PERSONA } from "@/lib/design/persona";
import { PRESETS, PRESET_FILTERS, presetDesign, type PresetTag } from "@/lib/design/presets";

export const Route = createFileRoute("/skabeloner")({
  head: () => ({
    meta: [
      { title: "Designs til små virksomheder – NemWeb" },
      { name: "description", content: "Se 12 hjemmesidedesigns til elektrikere, rengøring, restauranter, saloner, konsulenter og byggefirmaer." },
      { property: "og:title", content: "Designs – NemWeb" },
      { property: "og:description", content: "12 designs, der tilpasses hver virksomhed." },
    ],
  }),
  loader: () => getPublicConfig(),
  component: Templates,
});

const demoData = (t: Template): WizardData => ({
  business: { name: `${t.name} ${t.industry}`, industry: t.id, description: "", location: "København", phone: "12 34 56 78", email: "hej@eksempel.dk" },
  goals: ["Modtage tilbudsforespørgsler"],
  persona: NEUTRAL_PERSONA,
  mode: "any",
  primary: "",
  audience: "",
  pages: [...recommendPages(t.id, ["Modtage tilbudsforespørgsler"]), "Galleri"],
});

function Templates() {
  const { templateOverrides: overrides } = Route.useLoaderData();
  const industries = TEMPLATES.filter((t) => isTemplateEnabled(t.id, overrides)).map((t) => applyOverride(t, overrides[t.id]));
  const [industry, setIndustry] = useState(industries[0]?.id ?? "skoenhed");
  const [filter, setFilter] = useState<PresetTag | "alle">("alle");
  const [full, setFull] = useState<string | null>(null);
  const nav = useNavigate();
  const t = industries.find((x) => x.id === industry) ?? industries[0]!;
  // Fixed seeds keep server and browser renders identical.
  const sites = useMemo(() => {
    const data = demoData(t);
    return Object.fromEntries(PRESETS.map((p) => [p.id, buildSite(data, presetDesign(p, designInput(data), `skabelon-${t.id}`).design, overrides)]));
  }, [t, overrides]);
  const shown = PRESETS.filter((p) => filter === "alle" || p.tags.includes(filter));
  const use = (presetId: string) => {
    let prev: { data?: Partial<WizardData> } = {};
    try {
      prev = JSON.parse(localStorage.getItem(WIZARD_KEY) || "{}");
    } catch {}
    localStorage.setItem(WIZARD_KEY, JSON.stringify({ ...prev, step: 0, data: { ...(prev.data ?? {}), preset: presetId, business: { ...(prev.data?.business ?? {}), industry: t.id } } }));
    nav({ to: "/opret" });
  };
  const chip = (on: boolean) => `shrink-0 rounded-full px-4 py-2 text-[14px] font-semibold transition ${on ? "bg-foreground text-background" : "bg-card text-muted-foreground hover:text-foreground"}`;

  return (
    <MarketingShell>
      <section className="pb-10 pt-16 text-center md:pt-20">
        <div className="container-page">
          <span className="tag">Designs</span>
          <h1 className="display-xl mx-auto mt-4 max-w-4xl">
            12 designs
            <br />
            <span className="text-leaf">tilpasset jeres virksomhed</span>
          </h1>
          <p className="lede mx-auto mt-6 max-w-2xl">Vælg en branche og se designsene med dens tekster og billeder. I guiden ser du dem med jeres egen virksomhed, og hvert design tilpasses jeres farver, så ingen sider bliver ens.</p>
        </div>
      </section>
      <section className="container-page">
        <div className="mb-4 flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Branche">
          {industries.map((x) => (
            <button key={x.id} type="button" role="tab" aria-selected={x.id === t.id} onClick={() => setIndustry(x.id)} className={chip(x.id === t.id)}>{x.industry}</button>
          ))}
        </div>
        <div className="mb-6 flex gap-2 overflow-x-auto pb-1" aria-label="Filtrér designs">
          {PRESET_FILTERS.map((f) => (
            <button key={f.id} type="button" aria-pressed={filter === f.id} onClick={() => setFilter(f.id)} className={`shrink-0 rounded-full border px-3.5 py-1.5 text-[13px] font-medium ${filter === f.id ? "border-primary bg-primary/10" : "border-border text-muted-foreground hover:text-foreground"}`}>{f.label}</button>
          ))}
        </div>
        <div className="grid gap-6 rounded-[32px] bg-secondary p-4 sm:grid-cols-2 md:p-8 lg:grid-cols-3">
          {shown.map((p) => (
            <div key={p.id} className="flex flex-col overflow-hidden rounded-[26px] border border-border bg-card shadow-card">
              {/* The click target lies over the preview: a site has buttons of its own, and buttons must not nest. */}
              <div className="relative">
                <ScaledPreview height={860}><SiteRenderer site={sites[p.id]!} /></ScaledPreview>
                <button type="button" onClick={() => setFull(p.id)} aria-label={`Se ${p.name} i fuld størrelse`} className="absolute inset-0" />
              </div>
              <div className="flex flex-1 items-center justify-between gap-3 p-5">
                <div>
                  <h3 className="font-display text-xl">{p.name}</h3>
                  <p className="text-[14px] text-muted-foreground">{p.text}</p>
                </div>
                <button type="button" onClick={() => use(p.id)} className="shrink-0 rounded-full bg-accent px-4 py-2 font-display text-[14px] font-bold text-accent-foreground transition hover:brightness-105">Brug design</button>
              </div>
            </div>
          ))}
        </div>
      </section>
      <Dialog open={!!full} onOpenChange={(o) => !o && setFull(null)}>
        <DialogContent className="max-h-[90vh] max-w-5xl overflow-hidden p-0">
          <DialogTitle className="sr-only">{PRESETS.find((p) => p.id === full)?.name}</DialogTitle>
          {full && (
            <div className="max-h-[85vh] overflow-y-auto">
              <div className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-border bg-card px-5 py-3">
                <span className="font-semibold">{PRESETS.find((p) => p.id === full)?.name} · {t.industry}</span>
                <button type="button" onClick={() => use(full)} className="rounded-full bg-accent px-4 py-2 font-display text-[14px] font-bold text-accent-foreground">Brug design</button>
              </div>
              <SiteRenderer site={sites[full]!} />
            </div>
          )}
        </DialogContent>
      </Dialog>
    </MarketingShell>
  );
}
