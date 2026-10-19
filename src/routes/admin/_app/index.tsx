import { createFileRoute, Link } from "@tanstack/react-router";
import { Badge, PageHeader, Panel, Stat, Table, Td, dateTime, kr } from "@/components/admin/ui";
import { adminDashboard } from "@/functions/admin";

export const Route = createFileRoute("/admin/_app/")({
  loader: () => adminDashboard(),
  component: Dashboard,
});

function Dashboard() {
  const d = Route.useLoaderData();
  return (
    <>
      <PageHeader title="Dashboard" description="Overblik over kunder, sites og omsætning." />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <Stat label="Aktive kunder" value={d.customers} />
        <Stat label="Nye tilmeldinger" value={d.newSignups} hint="Seneste 30 dage" />
        <Stat label="Udgivne sites" value={d.activeSites} hint={`${d.totalSites} sites i alt`} />
        <Stat label="MRR" value={kr(d.mrr)} hint="Aktive abonnementer og tilkøb" />
        <Stat label="Aktive tilkøb" value={d.addonsActive} />
      </div>
      <Panel title="Seneste tilmeldinger" className="mt-6" actions={<Link to="/admin/kunder" className="text-[13px] text-primary hover:underline">Se alle</Link>}>
        <Table head={["Kunde", "Oprettet", "Status"]} empty={!d.latest.length && "Ingen kunder endnu."}>
          {d.latest.map((u) => (
            <tr key={u.id} className="hover:bg-secondary/50">
              <Td>
                <Link to="/admin/kunder/$id" params={{ id: u.id }} className="font-medium hover:underline">{u.name ?? u.email}</Link>
                {u.name && <div className="text-[12px] text-muted-foreground">{u.email}</div>}
              </Td>
              <Td className="text-muted-foreground">{dateTime(u.createdAt)}</Td>
              <Td>{u.verified ? <Badge tone="good">Bekræftet</Badge> : <Badge tone="warn">Afventer e-mail</Badge>}</Td>
            </tr>
          ))}
        </Table>
      </Panel>
    </>
  );
}
