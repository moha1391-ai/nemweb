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
      <section className="container-page pb-24 pt-16 md:pt-24">
        <div className="text-center"><span className="tag">Priser</span></div>
        <h1 className="display-xl mx-auto mt-4 max-w-3xl text-center">
          Én fast pris.
          <br />
          <span className="text-leaf">Alt er med.</span>
        </h1>
        <p className="lede mx-auto mb-14 mt-6 max-w-lg text-center">Vælg månedlig eller årlig betaling. Ingen oprettelsesgebyr.</p>
        <PricingTable />
      </section>
    </MarketingShell>
  ),
});
