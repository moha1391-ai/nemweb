import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowLeft, KeyRound, LogIn, Power } from "lucide-react";
import { toast } from "sonner";
import { Badge, PageHeader, Panel, Table, Td, date, dateTime } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { adminGetCustomer, adminImpersonate, adminSendPasswordReset, adminSetCustomerDisabled } from "@/functions/admin";

export const Route = createFileRoute("/admin/_app/kunder/$id")({
  loader: ({ params }) => adminGetCustomer({ data: { id: params.id } }),
  component: Customer,
});

const STATUS_LABEL = { draft: "Kladde", "published-pending": "Klar til udgivelse", published: "Udgivet" } as const;

function Customer() {
  const c = Route.useLoaderData();
  const router = useRouter();
  const [confirm, setConfirm] = useState<null | "disable" | "impersonate">(null);
  const u = c.user;

  const toggleDisabled = async () => {
    await adminSetCustomerDisabled({ data: { id: u.id, disabled: !u.disabled } });
    toast.success(u.disabled ? "Kunden er aktiveret." : "Kunden er deaktiveret og logget ud.");
    router.invalidate();
  };
  const sendReset = async () => {
    const res = await adminSendPasswordReset({ data: { id: u.id } });
    toast.success(`Link til nyt kodeord sendt til ${res.email}.`);
    router.invalidate();
  };
  const impersonate = async () => {
    const { url } = await adminImpersonate({ data: { id: u.id } });
    window.open(url, "_blank", "noopener");
  };

  return (
    <>
      <Link to="/admin/kunder" className="mb-3 inline-flex items-center gap-1 text-[13px] text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> Alle kunder
      </Link>
      <PageHeader
        title={u.name ?? u.email}
        description={u.name ? u.email : undefined}
        actions={
          <>
            <Button variant="outline" size="sm" onClick={sendReset}><KeyRound className="h-4 w-4" /> Send nyt kodeord</Button>
            <Button variant="outline" size="sm" onClick={() => setConfirm("disable")}><Power className="h-4 w-4" /> {u.disabled ? "Aktivér" : "Deaktivér"}</Button>
            <Button size="sm" disabled={u.disabled} onClick={() => setConfirm("impersonate")}><LogIn className="h-4 w-4" /> Log ind som kunde</Button>
          </>
        }
      />
      <div className="grid gap-4 lg:grid-cols-3">
        <Panel title="Konto">
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 p-4 text-[14px]">
            <dt className="text-muted-foreground">Status</dt>
            <dd>{u.disabled ? <Badge tone="bad">Deaktiveret</Badge> : u.locked ? <Badge tone="warn">Låst efter fejlforsøg</Badge> : u.verified ? <Badge tone="good">Aktiv</Badge> : <Badge tone="warn">Ubekræftet e-mail</Badge>}</dd>
            <dt className="text-muted-foreground">Firma</dt>
            <dd>{u.company ?? "–"}</dd>
            <dt className="text-muted-foreground">Telefon</dt>
            <dd>{u.phone ?? "–"}</dd>
            <dt className="text-muted-foreground">Oprettet</dt>
            <dd>{dateTime(u.createdAt)}</dd>
            <dt className="text-muted-foreground">Sidst logget ind</dt>
            <dd>{dateTime(u.lastLoginAt)}</dd>
          </dl>
        </Panel>
        <Panel title="Abonnement" className="lg:col-span-2">
          <Table head={["Plan", "Betaling", "Status", "Fornyes"]} empty={!c.subscriptions.length && "Intet abonnement endnu."}>
            {c.subscriptions.map((s) => (
              <tr key={s.id}>
                <Td className="font-medium">{s.planId}</Td>
                <Td>{s.interval === "yearly" ? "Årlig" : "Månedlig"}</Td>
                <Td><Badge tone={s.status === "active" ? "good" : s.status === "past_due" ? "warn" : "neutral"}>{s.status}</Badge></Td>
                <Td className="text-muted-foreground">{date(s.currentPeriodEnd)}</Td>
              </tr>
            ))}
          </Table>
          <div className="border-t border-border px-4 py-3 text-[14px]">
            <span className="text-muted-foreground">Tilkøb: </span>
            {c.addons.length ? c.addons.map((a) => <Badge key={a.id} tone={a.status === "active" ? "good" : "neutral"}>{a.name}</Badge>) : "Ingen"}
            <Link to="/admin/tilkoeb" className="ml-3 text-primary hover:underline">Administrér</Link>
          </div>
        </Panel>
      </div>
      <Panel title="Websites" className="mt-4">
        <Table head={["Adresse", "Skabelon", "Status", "Opdateret"]} empty={!c.sites.length && "Kunden har ingen sites endnu."}>
          {c.sites.map((s) => (
            <tr key={s.id}>
              <Td className="font-medium">{s.customDomain ?? `${s.slug}.nemweb.dk`}</Td>
              <Td>{s.templateId}</Td>
              <Td><Badge tone={s.status === "published" ? "good" : "neutral"}>{STATUS_LABEL[s.status]}</Badge></Td>
              <Td className="text-muted-foreground">{dateTime(s.updatedAt)}</Td>
            </tr>
          ))}
        </Table>
      </Panel>
      <Panel title="Seneste hændelser" className="mt-4">
        <Table head={["Tidspunkt", "Hændelse"]} empty={!c.log.length && "Ingen hændelser."}>
          {c.log.map((l) => (
            <tr key={l.id}>
              <Td className="whitespace-nowrap text-muted-foreground">{dateTime(l.createdAt)}</Td>
              <Td className="font-mono text-[13px]">{l.action}</Td>
            </tr>
          ))}
        </Table>
      </Panel>

      <AlertDialog open={!!confirm} onOpenChange={(o) => !o && setConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{confirm === "impersonate" ? `Log ind som ${u.email}?` : u.disabled ? "Aktivér kunden?" : "Deaktivér kunden?"}</AlertDialogTitle>
            <AlertDialogDescription>
              {confirm === "impersonate"
                ? "Portalen åbner i en ny fane med et tydeligt banner. Alt du gør som kunden, logges med dit navn."
                : u.disabled
                  ? "Kunden kan logge ind igen."
                  : "Kunden logges ud med det samme og kan ikke logge ind, før du aktiverer kontoen igen. Sitet påvirkes ikke."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annullér</AlertDialogCancel>
            <AlertDialogAction onClick={() => (confirm === "impersonate" ? impersonate() : toggleDisabled())}>{confirm === "impersonate" ? "Log ind som kunde" : u.disabled ? "Aktivér" : "Deaktivér"}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
