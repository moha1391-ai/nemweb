import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { customerLogout } from "@/functions/auth";

export const Route = createFileRoute("/portal/_app/")({
  component: PortalHome,
});

function PortalHome() {
  const { me } = Route.useRouteContext();
  const nav = useNavigate();
  return (
    <div className="grid min-h-[80vh] place-items-center p-6 text-center">
      <div>
        <h1 className="font-display text-3xl">Hej {me.user.name ?? me.user.email}</h1>
        <p className="mt-2 text-muted-foreground">Din oversigt bygges i fase 3.</p>
        <Button className="mt-6" variant="outline" onClick={async () => { await customerLogout(); nav({ to: "/portal/login" }); }}>Log ud</Button>
      </div>
    </div>
  );
}
