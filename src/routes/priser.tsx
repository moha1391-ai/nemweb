import { createFileRoute } from "@tanstack/react-router";
import { MarketingShell } from "@/components/marketing-shell";
import { PricingTable } from "@/components/pricing-table";

export const Route = createFileRoute("/priser")({
  head: () => ({
    meta: [
      { title: "Priser – Websmed" },
      { name: "description", content: "Faste månedspriser uden oprettelse. Hosting, SSL og ændringer inkluderet." },
      { property: "og:title", content: "Priser – Websmed" },
      { property: "og:description", content: "Faste månedspriser uden oprettelse." },
    ],
  }),
  component: () => (
    <MarketingShell>
      <section className="container-page py-20">
        <h1 className="text-center text-5xl font-bold">Priser</h1>
        <p className="mx-auto mb-12 mt-4 max-w-md text-center text-muted-foreground">Vælg månedlig eller årlig betaling. Ingen oprettelsesgebyr.</p>
        <PricingTable />
      </section>
    </MarketingShell>
  ),
});
