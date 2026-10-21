// schema.org markup for a published customer site: LocalBusiness with its own reviews.
// Reviews imported from Google are left out: Google's guidelines do not allow marking up
// reviews taken from other sites.
import type { Review, Site } from "./site";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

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
    logo: b.logo && /^https?:/.test(b.logo) ? b.logo : undefined,
    address: b.address
      ? { "@type": "PostalAddress", streetAddress: b.address, addressCountry: "DK" }
      : b.location
        ? { "@type": "PostalAddress", addressLocality: b.location, addressCountry: "DK" }
        : undefined,
    openingHoursSpecification: b.hours
      ?.map((d, i) => (d.closed ? null : { "@type": "OpeningHoursSpecification", dayOfWeek: `https://schema.org/${DAYS[i]}`, opens: d.open, closes: d.close }))
      .filter(Boolean),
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

// FAQPage markup for the site's "Spørgsmål og svar" section; null when it has no answered questions.
export function faqJsonLd(site: Site): string | null {
  const items = (site.sections.find((s) => s.type === "faq")?.items ?? []).filter((q) => q.title.trim() && q.text.trim());
  if (!items.length) return null;
  const data = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((q) => ({ "@type": "Question", name: q.title, acceptedAnswer: { "@type": "Answer", text: q.text } })),
  };
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
