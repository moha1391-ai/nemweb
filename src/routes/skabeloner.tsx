import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { MarketingShell } from "@/components/marketing-shell";
import { SiteRenderer } from "@/components/site-renderer";
import { ChevronRight } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { ScaledPreview } from "@/components/scaled-preview";
import { TEMPLATES, WIZARD_KEY, buildSite, recommendPages, type Template, type WizardData } from "@/lib/site";
import { pickDiverseDesigns, type Design } from "@/lib/design/dna";
import { getPublicConfig } from "@/functions/public";
import { applyOverride, isTemplateEnabled, type TemplateOverrides } from "@/lib/site";
import { NEUTRAL_PERSONA } from "@/lib/design/persona";

export const Route = createFileRoute("/skabeloner")({
  head: () => ({
    meta: [
      { title: "Skabeloner til små virksomheder – NemWeb" },
      { name: "description", content: "Se hjemmesideskabeloner til elektrikere, rengøring, restauranter, saloner, konsulenter og byggefirmaer." },
      { property: "og:title", content: "Skabeloner – NemWeb" },
      { property: "og:description", content: "Seks forskellige designs til danske små virksomheder." },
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
  pages: recommendPages(t.id, ["Modtage tilbudsforespørgsler"]),
});

// Fixed seeds keep server and browser renders identical. Each template avoids the ones
// before it, the same way real customer sites avoid each other.
const DEMO_DESIGNS = (() => {
  const shown: Design[] = [];
  return TEMPLATES.map((t) => {
    const designs = pickDiverseDesigns({ industry: t.id }, { count: 3, existing: shown, seed: `skabelon-${t.id}` }).map((c) => c.design);
    shown.push(designs[0]!);
    return designs;
  });
})();

function demoSite(t: Template, variant = 0, overrides: TemplateOverrides = {}) {
  return buildSite(demoData(t), DEMO_DESIGNS[TEMPLATES.indexOf(t)]![variant]!, overrides);
}

function Templates() {
  const { templateOverrides: overrides } = Route.useLoaderData();
  const visible = TEMPLATES.filter((t) => isTemplateEnabled(t.id, overrides)).map((t) => applyOverride(t, overrides[t.id]));
  const [preview, setPreview] = useState<Template | null>(null);
  const nav = useNavigate();
  const use = (t: Template) => {
    const prev = JSON.parse(localStorage.getItem(WIZARD_KEY) || "{}");
    localStorage.setItem(WIZARD_KEY, JSON.stringify({ ...prev, step: 0, data: { ...(prev.data ?? {}), business: { ...(prev.data?.business ?? {}), industry: t.id } } }));
    nav({ to: "/opret" });
  };
  return (
    <MarketingShell>
      <section className="pb-14 pt-16 text-center md:pt-20">
        <div className="container-page">
          <span className="tag">Skabeloner</span>
          <h1 className="display-xl mx-auto mt-4 max-w-4xl">
            Et startpunkt for hver branche
            <br />
            <span className="text-leaf">aldrig en kopi</span>
          </h1>
          <p className="lede mx-auto mt-6 max-w-2xl">Hver branche har et udgangspunkt. Selve designet sammensættes for hver kunde ud fra virksomhedens personlighed. Eksemplerne herunder er genereret på den måde.</p>
        </div>
      </section>
      <section className="container-page">
        <div className="grid gap-6 rounded-[32px] bg-secondary p-6 sm:grid-cols-2 md:p-10 lg:grid-cols-3">
          {visible.map((t) => (
            <div key={t.id} className="flex flex-col overflow-hidden rounded-[26px] border border-border bg-card shadow-card">
              <ScaledPreview height={860}>
                <SiteRenderer site={demoSite(TEMPLATES.find((x) => x.id === t.id)!, 0, overrides)} />
              </ScaledPreview>
              <div className="flex flex-1 flex-col p-7">
                <span className="tag w-fit">{t.industry}</span>
                <h3 className="mt-3 font-display text-2xl">{t.name}</h3>
                <p className="mt-1 text-[15px] text-muted-foreground">{t.style}</p>
                <div className="mt-6 flex items-center gap-5 text-[15px]">
                  <button type="button" onClick={() => use(t)} className="rounded-full bg-accent px-5 py-2.5 font-display text-[14px] font-bold text-accent-foreground transition hover:brightness-105">Brug skabelon</button>
                  <button type="button" onClick={() => setPreview(t)} className="inline-flex items-center font-semibold text-primary hover:underline">Se tre varianter <ChevronRight className="h-4 w-4" /></button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
      <Dialog open={!!preview} onOpenChange={(o) => !o && setPreview(null)}>
        <DialogContent className="max-h-[90vh] max-w-5xl overflow-hidden p-0">
          <DialogTitle className="sr-only">Forhåndsvisning</DialogTitle>
          {preview && (
            <div className="max-h-[85vh] overflow-y-auto">
              <p className="sticky top-0 z-10 border-b border-border bg-card px-5 py-3 text-sm text-muted-foreground">Samme branche og samme tekster, tre forskellige designs.</p>
              {[0, 1, 2].map((v) => (
                <div key={v} className="border-b-8 border-border">
                  <SiteRenderer site={demoSite(TEMPLATES.find((x) => x.id === preview.id)!, v, overrides)} />
                </div>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </MarketingShell>
  );
}
