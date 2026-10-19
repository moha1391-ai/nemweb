// schema.org markup for a published customer site: LocalBusiness with its own reviews.
// Reviews imported from Google are left out: Google's guidelines do not allow marking up
// reviews taken from other sites.
import type { Review, Site } from "./site";

export function siteJsonLd(site: Site, reviews: Review[], url: string) {
  const own = reviews.filter((r) => r.source === "manual");
  const b = site.business;
  const data: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: b.name,
    description: site.seo.description || undefined,
    url,
    telephone: b.phone || undefined,
    email: b.email || undefined,
    address: b.location ? { "@type": "PostalAddress", addressLocality: b.location, addressCountry: "DK" } : undefined,
  };
  if (own.length) {
    data["aggregateRating"] = {
      "@type": "AggregateRating",
      ratingValue: Number((own.reduce((a, r) => a + r.rating, 0) / own.length).toFixed(1)),
      reviewCount: own.length,
      bestRating: 5,
      worstRating: 1,
    };
    data["review"] = own.map((r) => ({
      "@type": "Review",
      author: { "@type": "Person", name: r.author },
      reviewBody: r.text,
      datePublished: r.date || undefined,
      reviewRating: { "@type": "Rating", ratingValue: r.rating, bestRating: 5, worstRating: 1 },
    }));
  }
  // "<" escaped so review text can never close the <script> tag.
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
