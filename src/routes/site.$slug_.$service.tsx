import { createFileRoute, notFound } from "@tanstack/react-router";
import { CookieConsent } from "@/components/cookie-consent";
import { SiteRenderer } from "@/components/site-renderer";
import { getPublicSite, sendContactMessage } from "@/functions/public";
import { openCookieSettings } from "@/lib/consent";
import { findService } from "@/lib/site";

// A service's own page on a published customer site, e.g. /site/salon-lyng/klip-farve.
export const Route = createFileRoute("/site/$slug_/$service")({
  loader: async ({ params }) => {
    const data = await getPublicSite({ data: { slug: params.slug } });
    const service = data && findService(data.site, params.service);
    if (!data || !service) throw notFound();
    return { ...data, service };
  },
  head: ({ loaderData }) => {
    if (!loaderData) return {};
    const { site, service } = loaderData;
    const where = site.business.location ? ` i ${site.business.location}` : "";
    const title = `${service.title}${where} | ${site.business.name}`;
    const description = (service.intro || service.text || site.seo.description).slice(0, 155);
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
      ],
    };
  },
  notFoundComponent: () => (
    <div className="grid min-h-screen place-items-center p-8 text-center">
      <div>
        <h1 className="text-2xl font-bold">Siden findes ikke</h1>
        <p className="mt-2 text-muted-foreground">Ydelsen findes ikke, eller siden er ikke udgivet endnu.</p>
      </div>
    </div>
  ),
  component: ServicePage,
});

function ServicePage() {
  const { site, reviews, cookiePolicyVersion } = Route.useLoaderData();
  const { service } = Route.useParams();
  return (
    <>
      <SiteRenderer
        site={site}
        page={service}
        basePath={`/site/${site.seo.slug}`}
        reviews={reviews}
        onContact={(m) => sendContactMessage({ data: { siteId: site.id, ...m } })}
        footerExtra={<button type="button" className="opacity-60 underline hover:opacity-100" onClick={openCookieSettings}>Cookieindstillinger</button>}
      />
      <CookieConsent scope={site.id} siteId={site.id} version={cookiePolicyVersion} accent={site.theme.primary} />
    </>
  );
}
