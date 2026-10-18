import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { MarketingShell } from "@/components/marketing-shell";
import { SiteRenderer } from "@/components/site-renderer";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { TEMPLATES, WIZARD_KEY, buildSite, recommendPages, type Template } from "@/lib/site";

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

function demoSite(t: Template) {
  return buildSite({
    business: { name: `${t.name} ${t.industry}`, industry: t.id, description: "", location: "København", phone: "12 34 56 78", email: "hej@eksempel.dk" },
    goals: ["Modtage tilbudsforespørgsler"],
    style: "auto",
    primary: "",
    audience: "",
    pages: recommendPages(t.id, ["Modtage tilbudsforespørgsler"]),
  });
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
        <p className="mt-4 max-w-lg text-muted-foreground">Hver skabelon har sit eget layout, typografi og farveunivers. Vælg en som udgangspunkt – alt kan ændres bagefter.</p>
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {TEMPLATES.map((t) => (
            <div key={t.id} className="overflow-hidden rounded-2xl border border-border bg-card shadow-card">
              <img src={t.image} alt={t.industry} loading="lazy" className="aspect-[16/10] w-full object-cover" />
              <div className="p-5">
                <div className="flex gap-2 text-xs">
                  <span className="rounded-full bg-secondary px-2.5 py-1 font-medium">{t.industry}</span>
                  <span className="rounded-full border border-border px-2.5 py-1 text-muted-foreground">{t.style}</span>
                </div>
                <h3 className="mt-3 text-xl font-bold">{t.name}</h3>
                <div className="mt-4 flex gap-2">
                  <Button variant="outline" size="sm" onClick={() => setPreview(t)}>Forhåndsvis</Button>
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
              <SiteRenderer site={demoSite(preview)} />
            </div>
          )}
        </DialogContent>
      </Dialog>
    </MarketingShell>
  );
}
