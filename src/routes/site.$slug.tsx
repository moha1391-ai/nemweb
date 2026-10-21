import { createFileRoute, notFound } from "@tanstack/react-router";
import { CookieConsent } from "@/components/cookie-consent";
import { SiteRenderer } from "@/components/site-renderer";
import { getPublicSite, sendContactMessage } from "@/functions/public";
import { openCookieSettings } from "@/lib/consent";
import { faqJsonLd, siteJsonLd } from "@/lib/structured-data";

// A published customer site. Later each site also gets <slug>.nemweb.dk and its own domain.
export const Route = createFileRoute("/site/$slug")({
  loader: async ({ params }) => {
    const data = await getPublicSite({ data: { slug: params.slug } });
    if (!data) throw notFound();
    return data;
  },
  head: ({ loaderData, params }) =>
    loaderData
      ? {
          meta: [
            { title: loaderData.site.seo.title || loaderData.site.business.name },
            { name: "description", content: loaderData.site.seo.description },
            { property: "og:title", content: loaderData.site.seo.title || loaderData.site.business.name },
            { property: "og:description", content: loaderData.site.seo.description },
          ],
          scripts: [
            { type: "application/ld+json", children: siteJsonLd(loaderData.site, loaderData.reviews, `/site/${params.slug}`) },
            ...(faqJsonLd(loaderData.site) ? [{ type: "application/ld+json", children: faqJsonLd(loaderData.site)! }] : []),
          ],
        }
      : {},
  notFoundComponent: () => (
    <div className="grid min-h-screen place-items-center p-8 text-center">
      <div>
        <h1 className="text-2xl font-bold">Siden findes ikke</h1>
        <p className="mt-2 text-muted-foreground">Den er måske ikke udgivet endnu.</p>
      </div>
    </div>
  ),
  component: PublicSite,
});

function PublicSite() {
  const { site, reviews, cookiePolicyVersion } = Route.useLoaderData();
  return (
    <>
      <SiteRenderer
        site={site}
        basePath={`/site/${site.seo.slug}`}
        reviews={reviews}
        onContact={(m) => sendContactMessage({ data: { siteId: site.id, ...m } })}
        footerExtra={<button type="button" className="opacity-60 underline hover:opacity-100" onClick={openCookieSettings}>Cookieindstillinger</button>}
      />
      <CookieConsent scope={site.id} siteId={site.id} version={cookiePolicyVersion} accent={site.theme.primary} />
    </>
  );
}
