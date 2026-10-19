import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { getAdminMe } from "@/functions/auth";

// Every admin page sits under this layout. The redirect only keeps the UI tidy;
// each admin server function checks the role itself (requireAdmin).
export const Route = createFileRoute("/admin/_app")({
  beforeLoad: async () => {
    const me = await getAdminMe();
    if (!me) throw redirect({ to: "/admin/login" });
    return { me };
  },
  component: () => <Outlet />,
});
