import { createFileRoute } from "@tanstack/react-router";
import { LegalPage, legalHead } from "@/components/legal-page";

export const Route = createFileRoute("/cookies")({
  head: legalHead("Cookiepolitik", "Hvilke cookies Websmed bruger og hvorfor."),
  component: () => (
    <LegalPage
      title="Cookiepolitik"
      sections={[
        ["Nødvendige", "Vi gemmer dit udkast lokalt i din browser, så du ikke mister arbejdet, hvis du lukker siden."],
        ["Statistik", "Statistikcookies bruges kun med dit samtykke."],
        ["Markedsføring", "Vi bruger ikke markedsføringscookies."],
      ]}
    />
  ),
});
