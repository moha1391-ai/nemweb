import { createFileRoute, Outlet, redirect, useNavigate } from "@tanstack/react-router";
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

function PortalLayout() {
  const { me } = Route.useRouteContext();
  const nav = useNavigate();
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
      <Outlet />
      <span hidden>{String(!!nav)}</span>
    </div>
  );
}
