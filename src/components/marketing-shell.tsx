import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";

export function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2 font-display text-xl font-bold tracking-tight">
      <span className="grid h-8 w-8 place-items-center rounded-lg bg-primary text-sm text-primary-foreground">W</span>
      Websmed
    </Link>
  );
}

export function MarketingShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 border-b border-border/60 bg-background/85 backdrop-blur">
        <div className="container-page flex h-16 items-center justify-between gap-6">
          <Logo />
          <nav className="hidden items-center gap-7 text-sm text-muted-foreground md:flex">
            <Link to="/skabeloner" className="hover:text-foreground">Skabeloner</Link>
            <Link to="/priser" className="hover:text-foreground">Priser</Link>
            <Link to="/mine-sider" className="hover:text-foreground">Mine hjemmesider</Link>
          </nav>
          <Button asChild size="sm">
            <Link to="/opret">Prøv det gratis</Link>
          </Button>
        </div>
      </header>
      <main>{children}</main>
      <footer className="mt-24 bg-ink text-ink-foreground">
        <div className="container-page grid gap-10 py-14 md:grid-cols-4">
          <div className="space-y-3">
            <div className="font-display text-xl font-bold">Websmed</div>
            <p className="text-sm opacity-70">Professionelle hjemmesider til danske små virksomheder – lavet med AI på få minutter.</p>
          </div>
          <div className="space-y-2 text-sm">
            <div className="font-semibold">Produkt</div>
            <Link to="/opret" className="block opacity-70 hover:opacity-100">Opret hjemmeside</Link>
            <Link to="/skabeloner" className="block opacity-70 hover:opacity-100">Skabeloner</Link>
            <Link to="/priser" className="block opacity-70 hover:opacity-100">Priser</Link>
          </div>
          <div className="space-y-2 text-sm">
            <div className="font-semibold">Juridisk</div>
            <Link to="/privatliv" className="block opacity-70 hover:opacity-100">Privatlivspolitik</Link>
            <Link to="/cookies" className="block opacity-70 hover:opacity-100">Cookiepolitik</Link>
            <Link to="/vilkaar" className="block opacity-70 hover:opacity-100">Handelsbetingelser</Link>
          </div>
          <div className="space-y-2 text-sm">
            <div className="font-semibold">Kontakt</div>
            <p className="opacity-70">hej@websmed.dk</p>
            <p className="opacity-70">Hverdage 9–16</p>
          </div>
        </div>
        <div className="container-page border-t border-ink-foreground/10 py-6 text-xs opacity-60">© {new Date().getFullYear()} Websmed. Alle priser er ekskl. moms.</div>
      </footer>
    </div>
  );
}
