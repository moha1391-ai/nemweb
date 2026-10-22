import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { z } from "zod";
import { HomePage, type HomeEditing } from "@/components/home-page";
import { getPublicConfig } from "@/functions/public";
import { homeContentSchema, PREVIEW_DRAFT, PREVIEW_EDIT, PREVIEW_READY, PREVIEW_SCROLL, PREVIEW_SELECT, PREVIEW_SELECTED, type HomeContent } from "@/lib/home-content";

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
  const { draft, editing } = usePreview(!!preview);
  return <HomePage content={draft ?? home} plans={plans} templateOverrides={templateOverrides} preview={!!preview} editing={editing} />;
}

// In preview, the page takes its content from the admin page that frames it (same origin only),
// and tells it about clicks on sections and texts edited on the page.
function usePreview(on: boolean): { draft: HomeContent | null; editing: HomeEditing | null } {
  const [draft, setDraft] = useState<HomeContent | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const framed = on && typeof window !== "undefined" && window.parent !== window;
  useEffect(() => {
    if (!framed) return;
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.source !== window.parent) return;
      const msg = e.data as { type?: string; content?: unknown; section?: string | null };
      if (msg.type === PREVIEW_DRAFT) {
        const parsed = homeContentSchema.safeParse(msg.content);
        if (parsed.success) setDraft(parsed.data);
      }
      if (msg.type === PREVIEW_SELECTED) setSelected(msg.section ?? null);
      if (msg.type === PREVIEW_SCROLL && msg.section) document.querySelector(`[data-home="${msg.section}"]`)?.scrollIntoView({ behavior: "smooth", block: "start" });
    };
    // Links and buttons stay on the page: the preview is for editing, not for leaving.
    const stay = (e: MouseEvent) => {
      if ((e.target as HTMLElement | null)?.closest("a")) e.preventDefault();
    };
    window.addEventListener("message", onMessage);
    document.addEventListener("click", stay, true);
    window.parent.postMessage({ type: PREVIEW_READY }, window.location.origin);
    return () => {
      window.removeEventListener("message", onMessage);
      document.removeEventListener("click", stay, true);
    };
  }, [framed]);
  const post = (msg: object) => window.parent.postMessage(msg, window.location.origin);
  const editing: HomeEditing | null = framed && draft
    ? { selected, select: (section) => post({ type: PREVIEW_SELECT, section }), edit: (path, value) => post({ type: PREVIEW_EDIT, path, value }) }
    : null;
  return { draft, editing };
}
