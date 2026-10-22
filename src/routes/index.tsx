import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { z } from "zod";
import { HomePage } from "@/components/home-page";
import { getPublicConfig } from "@/functions/public";
import { homeContentSchema, PREVIEW_DRAFT, PREVIEW_READY, PREVIEW_SCROLL, type HomeContent } from "@/lib/home-content";

export const Route = createFileRoute("/")({
  // ?preview: shown inside Admin → Forside, which sends the draft it is editing.
  validateSearch: z.object({ preview: z.boolean().optional().catch(undefined) }),
  loader: () => getPublicConfig(),
  head: ({ loaderData }) => {
    const seo = loaderData?.home.seo;
    return {
      meta: [
        { title: seo?.title ?? "NemWeb" },
        ...(seo?.description ? [{ name: "description", content: seo.description }, { property: "og:description", content: seo.description }] : []),
        ...(seo?.title ? [{ property: "og:title", content: seo.title }] : []),
      ],
    };
  },
  component: Index,
});

function Index() {
  const { plans, templateOverrides, home } = Route.useLoaderData();
  const { preview } = Route.useSearch();
  const draft = usePreviewDraft(!!preview);
  return <HomePage content={draft ?? home} plans={plans} templateOverrides={templateOverrides} preview={!!preview} />;
}

// In preview, the page takes its content from the admin page that frames it (same origin only).
function usePreviewDraft(on: boolean): HomeContent | null {
  const [draft, setDraft] = useState<HomeContent | null>(null);
  useEffect(() => {
    if (!on || window.parent === window) return;
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.source !== window.parent) return;
      const msg = e.data as { type?: string; content?: unknown; section?: string };
      if (msg.type === PREVIEW_DRAFT) {
        const parsed = homeContentSchema.safeParse(msg.content);
        if (parsed.success) setDraft(parsed.data);
      }
      if (msg.type === PREVIEW_SCROLL && msg.section) document.querySelector(`[data-home="${msg.section}"]`)?.scrollIntoView({ behavior: "smooth", block: "start" });
    };
    window.addEventListener("message", onMessage);
    window.parent.postMessage({ type: PREVIEW_READY }, window.location.origin);
    return () => window.removeEventListener("message", onMessage);
  }, [on]);
  return draft;
}
