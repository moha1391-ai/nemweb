import { createFileRoute, Link, useNavigate, useRouter } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowRight, Download, Globe, Plus, Trash2 } from "lucide-react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { portalDeleteSite, portalImportDrafts, portalOverview } from "@/functions/portal";
import { clearDrafts, deleteSite as forgetLocalDraft, loadSites, type Site } from "@/lib/site";

export const Route = createFileRoute("/portal/_app/")({
  loader: () => portalOverview(),
  head: () => ({ meta: [{ title: "Oversigt – NemWeb" }] }),
  component: Overview,
});

const STATUS = {
  draft: { label: "Kladde", cls: "bg-secondary text-muted-foreground" },
  "published-pending": { label: "Venter på udgivelse", cls: "bg-amber-500/15 text-amber-800" },
  published: { label: "Udgivet", cls: "bg-emerald-500/15 text-emerald-800" },
} as const;

function Overview() {
  const d = Route.useLoaderData();
  const { me } = Route.useRouteContext();
  const router = useRouter();
  const nav = useNavigate();
  // Sites made in this browser before the account existed.
  const [drafts, setDrafts] = useState<Site[]>([]);
  useEffect(() => setDrafts(loadSites()), []);

  const [deleting, setDeleting] = useState<{ id: string; name: string } | null>(null);
  const deleteSite = async () => {
    if (!deleting) return;
    const res = await portalDeleteSite({ data: { id: deleting.id } }).catch(() => ({ ok: false as const, error: "Kladden kunne ikke slettes. Prøv igen." }));
    setDeleting(null);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success(`${deleting.name} er slettet.`);
    router.invalidate();
  };

  const importDrafts = async () => {
    const { ids, skipped } = await portalImportDrafts({ data: { sites: drafts as never } });
    // The ones the plan had room for are imported in order; the rest stay in this browser.
    if (!skipped) clearDrafts();
    else for (const d of drafts.slice(0, ids.length)) forgetLocalDraft(d.id);
    setDrafts(drafts.slice(ids.length));
    if (ids.length) toast.success(ids.length === 1 ? "Hjemmesiden er gemt på din konto." : `${ids.length} hjemmesider er gemt på din konto.`);
    if (skipped) toast.error("Din plan har ikke plads til flere hjemmesider. Slet en kladde, eller opgrader for at gemme resten.");
    router.invalidate();
  };

  return (
    <div className="container-page py-10">
      <h1 className="font-display text-3xl">Hej {me.user.name?.split(" ")[0] ?? "der"}</h1>
      <p className="mt-2 max-w-2xl text-muted-foreground">{d.welcome}</p>

      {drafts.length > 0 && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-accent bg-accent/15 p-5">
          <div>
            <div className="font-semibold">Du har {drafts.length === 1 ? "en hjemmeside" : `${drafts.length} hjemmesider`} i denne browser, som ikke er gemt på din konto</div>
            <p className="text-[14px] text-muted-foreground">{drafts.map((s) => s.business.name).join(", ")}</p>
          </div>
          <Button onClick={importDrafts}><Download className="h-4 w-4" /> Gem på min konto</Button>
        </div>
      )}

      {!me.user.passwordSet && !me.impersonatedBy && (
        <Link to="/portal/profil" className="mt-6 flex items-center justify-between gap-4 rounded-2xl border border-accent bg-accent/15 p-5 hover:bg-accent/25">
          <span>
            <span className="block font-semibold">Vælg et kodeord, så du kan logge ind igen</span>
            <span className="text-[14px] text-muted-foreground">Vi har sendt et link til {me.user.email}. Har du ikke fået det, kan du sende det igen under Profil.</span>
          </span>
          <ArrowRight className="h-4 w-4 shrink-0" />
        </Link>
      )}

      {d.unreadMessages > 0 && (
        <Link to="/portal/henvendelser" className="mt-6 flex items-center justify-between gap-4 rounded-2xl border border-accent bg-accent/15 p-5 font-semibold hover:bg-accent/25">
          <span>Du har {d.unreadMessages === 1 ? "en ny henvendelse" : `${d.unreadMessages} nye henvendelser`} fra din hjemmeside</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      )}

      <div className="mt-8 flex items-center justify-between gap-4">
        <h2 className="font-display text-xl">Mine hjemmesider</h2>
        {d.allowance.drafts.used < d.allowance.drafts.allowed ? (
          <Button asChild variant="outline" size="sm"><Link to="/opret"><Plus className="h-4 w-4" /> Ny hjemmeside</Link></Button>
        ) : (
          // One good site rather than many drafts; more come with a plan that includes them.
          <p className="text-right text-[13px] text-muted-foreground">
            {d.allowance.drafts.allowed === 1 ? "Du har 1 kladde, som er det, din plan giver." : `Du har ${d.allowance.drafts.allowed} kladder, som er det, din plan giver.`}{" "}
            <Link to="/portal/abonnement" className="font-semibold text-primary hover:underline">Se planer</Link>
          </p>
        )}
      </div>
      <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {d.sites.map((s) => (
          <div key={s.id} className="flex flex-col rounded-2xl border border-border bg-card p-5 shadow-card">
            <span className={`w-fit rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${STATUS[s.status].cls}`}>{STATUS[s.status].label}</span>
            <h3 className="mt-3 font-display text-lg">{s.name}</h3>
            <p className="flex items-center gap-1.5 text-[14px] text-muted-foreground"><Globe className="h-3.5 w-3.5" />{s.customDomain ?? `${s.slug}.nemweb.dk`}</p>
            <p className="mt-1 text-[12px] text-muted-foreground">Ændret {new Date(s.updatedAt).toLocaleString("da-DK", { dateStyle: "short", timeStyle: "short" })}</p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Button size="sm" onClick={() => nav({ to: "/portal/sites/$siteId", params: { siteId: s.id } })}>Redigér <ArrowRight className="h-4 w-4" /></Button>
              {s.status === "published" && <a href={`/site/${s.slug}`} target="_blank" rel="noreferrer" className="text-[14px] font-semibold text-primary hover:underline">Se siden</a>}
              {s.status === "draft" && !me.impersonatedBy && (
                <Button size="sm" variant="ghost" className="ml-auto text-muted-foreground hover:bg-destructive/10 hover:text-destructive" onClick={() => setDeleting({ id: s.id, name: s.name })}>
                  <Trash2 className="h-4 w-4" /> Slet
                </Button>
              )}
            </div>
          </div>
        ))}
        {!d.sites.length && (
          <div className="rounded-2xl border border-dashed border-border p-8 text-center md:col-span-2 lg:col-span-3">
            <p className="text-muted-foreground">Du har ingen hjemmesider endnu.</p>
            <Button asChild className="mt-4"><Link to="/opret">Lav din første hjemmeside</Link></Button>
          </div>
        )}
      </div>

      <div className="mt-10 grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-border bg-card p-5">
          <h2 className="font-display text-lg">Abonnement</h2>
          <p className="mt-1 text-[14px] text-muted-foreground">{d.subscription ? `${d.subscription.planName}, ${d.subscription.interval === "yearly" ? "årlig" : "månedlig"} betaling` : "Du har ikke valgt en plan endnu."}</p>
          <Link to="/portal/abonnement" className="mt-3 inline-block text-[14px] font-semibold text-primary hover:underline">Se abonnement og fakturaer</Link>
        </div>
        <div className="rounded-2xl border border-border bg-card p-5">
          <h2 className="font-display text-lg">Tilkøb</h2>
          <p className="mt-1 text-[14px] text-muted-foreground">{d.addons.filter((a) => a.active).map((a) => a.name).join(", ") || "Ingen tilkøb endnu."}</p>
          <Link to="/portal/tilkoeb" className="mt-3 inline-block text-[14px] font-semibold text-primary hover:underline">Se tilkøbsmoduler</Link>
        </div>
      </div>
      <AlertDialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Slet {deleting?.name}?</AlertDialogTitle>
            <AlertDialogDescription>Kladden slettes for altid, med tekster, anmeldelser og henvendelser. Det kan ikke fortrydes. Dine uploadede billeder bliver liggende på kontoen.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Behold kladden</AlertDialogCancel>
            <AlertDialogAction onClick={deleteSite} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Slet kladden</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <p className="mt-10 text-[14px] text-muted-foreground">Brug for hjælp? Skriv til <span className="font-semibold text-foreground">{d.supportEmail}</span>.</p>
    </div>
  );
}
