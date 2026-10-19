import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback } from "react";
import { ArrowLeft } from "lucide-react";
import { SiteEditor } from "@/components/site-editor";
import { Button } from "@/components/ui/button";
import { portalGetSite, portalSaveSite } from "@/functions/portal";
import type { Site } from "@/lib/site";

export const Route = createFileRoute("/portal/_app/sites/$siteId")({
  loader: ({ params }) => portalGetSite({ data: { id: params.siteId } }),
  head: () => ({ meta: [{ title: "Redigér hjemmeside – NemWeb" }] }),
  component: PortalEditor,
});

function PortalEditor() {
  const { site, others } = Route.useLoaderData();
  const save = useCallback(async (s: Site) => {
    await portalSaveSite({ data: { site: s as never } });
  }, []);
  return (
    <SiteEditor
      initial={site}
      save={save}
      others={others}
      back={<Button asChild variant="ghost" size="sm"><Link to="/portal" aria-label="Tilbage til oversigten"><ArrowLeft className="h-4 w-4" /></Link></Button>}
    />
  );
}
