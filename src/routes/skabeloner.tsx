import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { MarketingShell } from "@/components/marketing-shell";
import { SiteRenderer } from "@/components/site-renderer";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { ScaledPreview } from "@/components/scaled-preview";
import { TEMPLATES, WIZARD_KEY, buildSite, recommendPages, type Template, type WizardData } from "@/lib/site";
import { pickDiverseDesigns, type Design } from "@/lib/design/dna";
import { NEUTRAL_PERSONA } from "@/lib/design/persona";

export const Route = createFileRoute("/skabeloner")({
  head: () => ({
    meta: [
      { title: "Skabeloner til små virksomheder – Websmed" },
      { name: "description", content: "Se hjemmesideskabeloner til elektrikere, rengøring, restauranter, saloner, konsulenter og byggefirmaer." },
      { property: "og:title", content: "Skabeloner – Websmed" },
      { property: "og:description", content: "Seks forskellige designs til danske små virksomheder." },
    ],
  }),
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

function demoSite(t: Template, variant = 0) {
  return buildSite(demoData(t), DEMO_DESIGNS[TEMPLATES.indexOf(t)]![variant]!);
}

function Templates() {
  const [preview, setPreview] = useState<Template | null>(null);
  const nav = useNavigate();
  const use = (t: Template) => {
    const prev = JSON.parse(localStorage.getItem(WIZARD_KEY) || "{}");
    localStorage.setItem(WIZARD_KEY, JSON.stringify({ ...prev, step: 0, data: { ...(prev.data ?? {}), business: { ...(prev.data?.business ?? {}), industry: t.id } } }));
    nav({ to: "/opret" });
  };
  return (
    <MarketingShell>
      <section className="container-page py-20">
        <h1 className="text-5xl font-bold">Skabeloner</h1>
        <p className="mt-4 max-w-xl text-muted-foreground">Skabelonerne er startpunkter for hver branche. Selve designet sammensættes for hver kunde ud fra virksomhedens personlighed, så to sider fra samme branche ikke ligner hinanden. Eksemplerne herunder er genereret på den måde.</p>
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {TEMPLATES.map((t) => (
            <div key={t.id} className="overflow-hidden rounded-2xl border border-border bg-card shadow-card">
              <ScaledPreview height={800} className="border-b border-border">
                <SiteRenderer site={demoSite(t)} />
              </ScaledPreview>
              <div className="p-5">
                <div className="flex gap-2 text-xs">
                  <span className="rounded-full bg-secondary px-2.5 py-1 font-medium">{t.industry}</span>
                  <span className="rounded-full border border-border px-2.5 py-1 text-muted-foreground">{t.style}</span>
                </div>
                <h3 className="mt-3 text-xl font-bold">{t.name}</h3>
                <div className="mt-4 flex gap-2">
                  <Button variant="outline" size="sm" onClick={() => setPreview(t)}>Se tre varianter</Button>
                  <Button size="sm" onClick={() => use(t)}>Brug skabelon</Button>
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
                  <SiteRenderer site={demoSite(preview, v)} />
                </div>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </MarketingShell>
  );
}
