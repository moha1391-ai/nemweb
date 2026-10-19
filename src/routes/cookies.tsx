import { createFileRoute } from "@tanstack/react-router";
import { LegalPage, legalHead } from "@/components/legal-page";

export const Route = createFileRoute("/cookies")({
  head: legalHead("Cookiepolitik", "Hvilke cookies NemWeb bruger og hvorfor."),
  component: () => (
    <LegalPage
      title="Cookiepolitik"
      sections={[
        ["Nødvendige", "Vi gemmer dit udkast og dit cookievalg lokalt i din browser, og når du er logget ind, bruger vi en sikker login-cookie. De kræver ikke samtykke."],
        ["Statistik", "Statistikcookies bruges kun, hvis du siger ja. Vi bruger dem ikke i øjeblikket."],
        ["Markedsføring", "Markedsføringscookies bruges kun, hvis du siger ja. Vi bruger dem ikke i øjeblikket."],
        ["Dit samtykke", "Vi gemmer, hvad du har valgt, hvornår og under hvilken version af politikken, så vi kan dokumentere det. Din IP-adresse gemmes kun forkortet og krypteret. Du kan altid ændre eller trække dit samtykke tilbage via \"Cookieindstillinger\" nederst på siden."],
      ]}
    />
  ),
});
