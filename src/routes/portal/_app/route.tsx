import { createFileRoute, Link, Outlet, redirect, useNavigate, useRouterState } from "@tanstack/react-router";
import { ShieldAlert } from "lucide-react";
import { customerLogout, getCustomerMe } from "@/functions/auth";

// Every portal page sits under this layout. Each portal server function also checks
// the session itself (requireCustomer); this redirect only keeps the UI tidy.
export const Route = createFileRoute("/portal/_app")({
  beforeLoad: async () => {
    const me = await getCustomerMe();
    if (!me) throw redirect({ to: "/portal/login" });
    return { me };
  },
  component: PortalLayout,
});

const NAV = [
  { to: "/portal", label: "Oversigt", exact: true },
  { to: "/portal/henvendelser", label: "Henvendelser" },
  { to: "/portal/anmeldelser", label: "Anmeldelser" },
  { to: "/portal/tilkoeb", label: "Tilkøb" },
  { to: "/portal/abonnement", label: "Abonnement" },
  { to: "/portal/profil", label: "Profil" },
] as const;

function PortalLayout() {
  const { me } = Route.useRouteContext();
  const nav = useNavigate();
  const path = useRouterState({ select: (s) => s.location.pathname });
  // The editor uses the whole screen, so it gets no portal header.
  const inEditor = /^\/portal\/sites\/[^/]+/.test(path);
  return (
    <div className="min-h-screen bg-background">
      {me.impersonatedBy && (
        <div role="status" className="sticky top-0 z-50 flex flex-wrap items-center justify-center gap-3 bg-destructive px-4 py-2 text-[14px] font-semibold text-white">
          <ShieldAlert className="h-4 w-4" />
          Du er logget ind som {me.user.email} ({me.impersonatedBy}). Alt du gør, logges.
          <button
            type="button"
            className="rounded-full bg-white/20 px-3 py-0.5 hover:bg-white/30"
            onClick={async () => {
              await customerLogout();
              window.location.href = "/admin/kunder";
            }}
          >
            Afslut
          </button>
        </div>
      )}
      {!inEditor && (
        <header className="border-b border-border bg-card">
          <div className="container-page flex h-16 items-center justify-between gap-4">
            <Link to="/portal" className="flex items-center gap-2 font-display text-lg font-bold">
              <span className="grid h-8 w-8 place-items-center rounded-xl bg-accent text-sm text-accent-foreground">N</span>
              <span className="hidden sm:inline">NemWeb</span>
            </Link>
            <nav className="flex items-center gap-1 overflow-x-auto text-[14px] font-semibold">
              {NAV.map((n) => {
                const active = "exact" in n ? path === n.to || path === `${n.to}/` : path.startsWith(n.to);
                return (
                  <Link key={n.to} to={n.to} className={`whitespace-nowrap rounded-full px-3 py-1.5 ${active ? "bg-accent/30 text-foreground" : "text-muted-foreground hover:text-foreground"}`}>
                    {n.label}
                  </Link>
                );
              })}
            </nav>
            <button
              type="button"
              className="whitespace-nowrap text-[14px] font-semibold text-muted-foreground hover:text-foreground"
              onClick={async () => {
                await customerLogout();
                nav({ to: "/portal/login" });
              }}
            >
              Log ud
            </button>
          </div>
        </header>
      )}
      <Outlet />
    </div>
  );
}
