import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { Badge, PageHeader, Panel } from "@/components/admin/ui";
import { FormError } from "@/components/auth-card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { adminGetSettings, adminUpdateSetting } from "@/functions/admin";
import { TEMPLATES, type TemplateOverrides } from "@/lib/site";
import { GENES, HERO_LABELS, SERVICES_LABELS } from "@/lib/design/dna";

export const Route = createFileRoute("/admin/_app/skabeloner")({
  loader: async () => (await adminGetSettings()).values["templates.overrides"],
  component: TemplatesAdmin,
});

const SECTION_LABELS = ["Topsektion", "Ydelser", "Om os", "Galleri", "Udtalelser", "Priser", "Opfordring", "Kontakt"];

// Services are edited as "Titel | tekst", one per line.
const servicesToText = (s: { title: string; text: string }[]) => s.map((x) => `${x.title} | ${x.text}`).join("\n");
const textToServices = (t: string) =>
  t
    .split("\n")
    .map((l) => l.split("|").map((p) => p.trim()))
    .filter(([title]) => !!title)
    .map(([title, text]) => ({ title: title!, text: text ?? "" }));

function TemplatesAdmin() {
  const saved = Route.useLoaderData();
  const router = useRouter();
  const [overrides, setOverrides] = useState<TemplateOverrides>(saved);
  const [error, setError] = useState<string | null>(null);
  const edit = (id: string, patch: Partial<TemplateOverrides[string]>) => setOverrides((o) => ({ ...o, [id]: { enabled: o[id]?.enabled ?? true, ...o[id], ...patch } }));

  const save = async () => {
    const res = await adminUpdateSetting({ data: { key: "templates.overrides", value: overrides } });
    if (!res.ok) return setError(res.error);
    setError(null);
    toast.success("Skabelonerne er gemt.");
    router.invalidate();
  };

  return (
    <>
      <PageHeader
        title="Skabeloner"
        description="Hver branche har en skabelon med standardtekster. Selve designet sammensættes af designmotoren for hver kunde. Ændringer gælder for nye sites."
        actions={
          <>
            <Button variant="outline" size="sm" asChild><a href="/skabeloner" target="_blank" rel="noreferrer"><ExternalLink className="h-4 w-4" /> Se skabelonsiden</a></Button>
            <Button size="sm" onClick={save}>Gem ændringer</Button>
          </>
        }
      />
      {error && <div className="mb-4"><FormError>{error}</FormError></div>}
      <Panel title="Sektioner og designvarianter" className="mb-4">
        <div className="grid gap-4 p-4 text-[14px] md:grid-cols-3">
          <div><div className="mb-1 font-medium">Sektioner</div><p className="text-muted-foreground">{SECTION_LABELS.join(", ")}</p></div>
          <div><div className="mb-1 font-medium">Topsektioner ({Object.keys(HERO_LABELS).length})</div><p className="text-muted-foreground">{Object.values(HERO_LABELS).join(", ")}</p></div>
          <div><div className="mb-1 font-medium">Ydelses-layouts ({Object.keys(SERVICES_LABELS).length})</div><p className="text-muted-foreground">{Object.values(SERVICES_LABELS).join(", ")}</p></div>
          <p className="text-muted-foreground md:col-span-3">Designmotoren har {Object.keys(GENES).length} designvalg (gener). Varianterne vedligeholdes i koden (src/lib/design og src/components/site-renderer.tsx), så de altid er testet.</p>
        </div>
      </Panel>
      <div className="grid gap-4 lg:grid-cols-2">
        {TEMPLATES.map((t) => {
          const o = overrides[t.id];
          const enabled = o?.enabled !== false;
          return (
            <Panel key={t.id} title={`${t.name} · ${t.industry}`} actions={enabled ? <Badge tone="good">Synlig</Badge> : <Badge>Skjult</Badge>}>
              <div className="space-y-3 p-4">
                <label className="flex items-center justify-between gap-3 text-[14px]">Vis på skabelonsiden <Switch checked={enabled} onCheckedChange={(v) => edit(t.id, { enabled: v })} /></label>
                <div className="space-y-1">
                  <Label htmlFor={`tl-${t.id}`}>Overskrifter til topsektionen (én pr. linje)</Label>
                  <Textarea id={`tl-${t.id}`} rows={3} value={(o?.taglines ?? t.taglines).join("\n")} onChange={(e) => edit(t.id, { taglines: e.target.value.split("\n").map((s) => s.trim()).filter(Boolean) })} />
                </div>
                <div className="space-y-1">
                  <Label htmlFor={`sv-${t.id}`}>Standardydelser ("Titel | tekst", én pr. linje)</Label>
                  <Textarea id={`sv-${t.id}`} rows={4} className="font-mono text-[13px]" value={servicesToText(o?.services ?? t.services)} onChange={(e) => edit(t.id, { services: textToServices(e.target.value) })} />
                </div>
              </div>
            </Panel>
          );
        })}
      </div>
    </>
  );
}
