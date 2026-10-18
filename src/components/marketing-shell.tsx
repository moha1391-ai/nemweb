import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

export function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2 font-display text-[17px] font-semibold tracking-tight">
      <span className="grid h-6 w-6 place-items-center rounded-[7px] bg-foreground text-[11px] font-bold text-background">W</span>
      Websmed
    </Link>
  );
}

const NAV = [
  { to: "/skabeloner", label: "Skabeloner" },
  { to: "/priser", label: "Priser" },
  { to: "/mine-sider", label: "Mine hjemmesider" },
] as const;

export function MarketingShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-background">
      {/* Translucent bar: content shows through faintly as it scrolls underneath. */}
      <header className="sticky top-0 z-40 border-b border-foreground/[0.06] bg-background/72 backdrop-blur-xl backdrop-saturate-150">
        <div className="container-page flex h-12 items-center justify-between gap-6">
          <Logo />
          <nav className="hidden items-center gap-8 text-[13px] text-foreground/75 md:flex">
            {NAV.map((n) => (
              <Link key={n.to} to={n.to} className="transition-colors hover:text-foreground" activeProps={{ className: "text-foreground" }}>
                {n.label}
              </Link>
            ))}
          </nav>
          <Link to="/opret" className="rounded-full bg-primary px-3.5 py-1.5 text-[13px] font-medium text-primary-foreground transition hover:brightness-110">
            Prøv gratis
          </Link>
        </div>
      </header>
      <main>{children}</main>
      <footer className="bg-secondary text-[12px] text-muted-foreground">
        <div className="container-page py-10">
          <p className="max-w-3xl border-b border-border pb-6 leading-relaxed">
            Websmed bygger hjemmesider til danske små virksomheder. Hver side får sit eget design ud fra virksomhedens personlighed. Alle priser er ekskl. moms. Betaling og udgivelse er endnu ikke aktiveret.
          </p>
          <div className="grid gap-8 py-8 sm:grid-cols-3">
            <div className="space-y-2">
              <div className="font-semibold text-foreground">Produkt</div>
              <Link to="/opret" className="block hover:text-foreground hover:underline">Opret hjemmeside</Link>
              <Link to="/skabeloner" className="block hover:text-foreground hover:underline">Skabeloner</Link>
              <Link to="/priser" className="block hover:text-foreground hover:underline">Priser</Link>
            </div>
            <div className="space-y-2">
              <div className="font-semibold text-foreground">Juridisk</div>
              <Link to="/privatliv" className="block hover:text-foreground hover:underline">Privatlivspolitik</Link>
              <Link to="/cookies" className="block hover:text-foreground hover:underline">Cookiepolitik</Link>
              <Link to="/vilkaar" className="block hover:text-foreground hover:underline">Handelsbetingelser</Link>
            </div>
            <div className="space-y-2">
              <div className="font-semibold text-foreground">Kontakt</div>
              <p>hej@websmed.dk</p>
              <p>Hverdage 9–16</p>
            </div>
          </div>
          <div className="border-t border-border pt-5">© {new Date().getFullYear()} Websmed. Alle rettigheder forbeholdes.</div>
        </div>
      </footer>
    </div>
  );
}
