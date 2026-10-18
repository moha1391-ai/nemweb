import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PLANS } from "@/lib/plans";

export function PricingTable() {
  const [yearly, setYearly] = useState(true);
  return (
    <div>
      <div className="mx-auto mb-10 flex w-fit rounded-full border border-border bg-card p-1 text-sm">
        {[
          [false, "Månedlig"],
          [true, "Årlig – spar 20%"],
        ].map(([v, l]) => (
          <button
            key={String(v)}
            onClick={() => setYearly(v as boolean)}
            className={`rounded-full px-5 py-2 transition ${yearly === v ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}
          >
            {l as string}
          </button>
        ))}
      </div>
      <div className="grid gap-5 md:grid-cols-3">
        {PLANS.map((p) => (
          <div
            key={p.id}
            className={`relative rounded-2xl border p-7 shadow-card transition hover:-translate-y-0.5 ${p.highlight ? "border-primary bg-card ring-1 ring-primary" : "border-border bg-card"}`}
          >
            {p.highlight && <span className="absolute -top-3 left-7 rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground">Mest valgt</span>}
            <h3 className="text-xl font-bold">{p.name}</h3>
            <div className="mt-4 flex items-baseline gap-1">
              <span className="font-display text-4xl font-bold">{yearly ? p.yearlyPerMonth : p.monthly} kr.</span>
              <span className="text-sm text-muted-foreground">/md.</span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">{yearly ? `Faktureres årligt (${p.yearlyPerMonth * 12} kr.)` : "Ingen binding"} · Ingen oprettelse</p>
            <ul className="mt-6 space-y-2.5 text-sm">
              {p.features.map((f) => (
                <li key={f} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />{f}</li>
              ))}
            </ul>
            <Button asChild className="mt-7 w-full" variant={p.highlight ? "default" : "outline"}>
              <Link to="/opret">Kom i gang</Link>
            </Button>
          </div>
        ))}
      </div>
      <p className="mt-6 text-center text-xs text-muted-foreground">Priserne er illustrative. Betaling er endnu ikke aktiveret – du kan bygge og se din side gratis.</p>
    </div>
  );
}
