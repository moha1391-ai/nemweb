import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { adminLogout } from "@/functions/auth";

export const Route = createFileRoute("/admin/_app/")({
  component: AdminHome,
});

function AdminHome() {
  const { me } = Route.useRouteContext();
  const nav = useNavigate();
  return (
    <div className="grid min-h-screen place-items-center bg-background p-6 text-center">
      <div>
        <h1 className="font-display text-3xl">Velkommen, {me.name ?? me.username}</h1>
        <p className="mt-2 text-muted-foreground">Dashboardet bygges i næste fase.</p>
        <Button className="mt-6" variant="outline" onClick={async () => { await adminLogout(); nav({ to: "/admin/login" }); }}>Log ud</Button>
      </div>
    </div>
  );
}
