import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { z } from "zod";
import { ArrowRight, CalendarCheck, Crown, Info, Mail, MapPin, MessageSquare, Monitor, Phone, Smartphone, Tablet, TrendingDown, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CheckList, ScoreSummary } from "@/components/seo-ui";
import { portalGoogle } from "@/functions/portal";
import type { SeoCheck } from "@/lib/seo";
import type { SiteStats } from "@/server/analytics";

// The Google module in the portal: the SEO check with its history, and the visitor statistics.
export const Route = createFileRoute("/portal/_app/google")({
  validateSearch: z.object({ site: z.string().max(64).optional().catch(undefined), days: z.union([z.literal(7), z.literal(30), z.literal(90)]).catch(30) }),
  loaderDeps: ({ search }) => search,
  loader: ({ deps }) => portalGoogle({ data: { siteId: deps.site, days: deps.days } }),
  head: () => ({ meta: [{ title: "Google og statistik – NemWeb" }] }),
  component: GooglePage,
});

type Data = NonNullable<ReturnType<typeof Route.useLoaderData>>;
type Stats = SiteStats;

const nf = (n: number) => n.toLocaleString("da-DK");
const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);

function GooglePage() {
  const d = Route.useLoaderData();
  const search = Route.useSearch();
  const nav = useNavigate({ from: Route.fullPath });
  if (!d)
    return (
      <div className="container-page py-10">
        <h1 className="font-display text-3xl">Google og statistik</h1>
        <p className="mt-2 text-muted-foreground">Du har ingen hjemmeside endnu.</p>
        <Button asChild className="mt-6"><Link to="/opret">Lav din hjemmeside</Link></Button>
      </div>
    );
  const fix = (c: SeoCheck) =>
    c.fix?.kind === "page" ? (
      <Button asChild size="sm" variant="outline"><Link to="/portal/anmeldelser">Gå til Anmeldelser <ArrowRight className="h-4 w-4" /></Link></Button>
    ) : c.fix ? (
      <Button asChild size="sm" variant="outline"><Link to="/portal/sites/$siteId" params={{ siteId: d.site.id }} search={{ panel: "google" }}>Ret i editoren <ArrowRight className="h-4 w-4" /></Link></Button>
    ) : null;

  return (
    <div className="container-page py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl">Google og statistik</h1>
          <p className="mt-2 max-w-2xl text-muted-foreground">Hvor godt {d.site.name} står i Google, hvad du kan gøre bedre, og hvem der besøger siden.</p>
        </div>
        {d.sites.length > 1 && (
          <select value={d.site.id} onChange={(e) => nav({ search: { ...search, site: e.target.value } })} className="h-10 rounded-full border border-input bg-card px-3 text-[14px]" aria-label="Vælg hjemmeside">
            {d.sites.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.slug})</option>)}
          </select>
        )}
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        {/* The SEO check. */}
        <section className="space-y-5 rounded-3xl border border-border bg-card p-6" aria-labelledby="seo-h">
          <div className="flex items-center justify-between gap-3">
            <h2 id="seo-h" className="font-display text-xl">SEO-tjek</h2>
            <Button asChild size="sm"><Link to="/portal/sites/$siteId" params={{ siteId: d.site.id }} search={{ panel: "google" }}>Forbedr siden</Link></Button>
          </div>
          <ScoreSummary score={d.report.score} checks={d.report.checks} />
          {d.report.keyword ? <p className="text-[14px]">Søgeord: <b>{d.report.keyword}</b></p> : <p className="text-[14px] text-muted-foreground">Intet søgeord valgt endnu.</p>}
          {d.unlocked && d.history.length > 1 && <ScoreHistory history={d.history} />}
          <CheckList checks={d.report.checks} fixButton={fix} limit={d.unlocked ? undefined : 3} />
        </section>

        {/* Visitors. */}
        <section className="space-y-5 rounded-3xl border border-border bg-card p-6" aria-labelledby="stats-h">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="stats-h" className="font-display text-xl">Besøgende</h2>
            {d.unlocked && (
              <div className="flex rounded-full bg-secondary p-1 text-[13px] font-semibold" role="radiogroup" aria-label="Periode">
                {([7, 30, 90] as const).map((n) => (
                  <button key={n} type="button" role="radio" aria-checked={search.days === n} onClick={() => nav({ search: { ...search, days: n } })} className={`rounded-full px-3 py-1 ${search.days === n ? "bg-card shadow-sm" : "text-muted-foreground"}`}>{n} dage</button>
                ))}
              </div>
            )}
          </div>
          {!d.unlocked || !d.stats ? (
            <Locked />
          ) : (
            <>
              {d.site.status !== "published" && (
                <p className="flex items-start gap-2 rounded-2xl bg-secondary p-4 text-[14px]"><Info className="mt-0.5 h-4 w-4 shrink-0" />Statistikken begynder, når siden er udgivet.</p>
              )}
              <StatsView stats={d.stats as SiteStats} slug={d.site.slug} days={search.days} />
            </>
          )}
        </section>
      </div>
      <p className="mt-6 max-w-3xl text-[13px] text-muted-foreground">
        Statistikken bruger ingen cookies og gemmer ingen IP-adresser. En besøgende tælles én gang om dagen, og besøgende, der har bedt om ikke at blive sporet, tælles ikke med. Søgeord fra Google (hvad folk søgte på) kræver Google Search Console, som kan forbindes, når siden har sit eget domæne.
      </p>
    </div>
  );
}

function Locked() {
  return (
    <div className="rounded-2xl border border-accent bg-accent/15 p-6">
      <p className="flex items-center gap-2 font-display text-lg"><Crown className="h-5 w-5 text-primary" /> Med et abonnement</p>
      <p className="mt-1 text-[14px] text-muted-foreground">Se hvor mange der besøger siden, hvor de kommer fra (Google, Facebook …), og hvor mange der ringer, booker eller skriver. Plus alle råd fra SEO-tjekket og hvordan scoren udvikler sig.</p>
      <Button asChild className="mt-4"><Link to="/portal/abonnement">Se abonnementer</Link></Button>
    </div>
  );
}

function ScoreHistory({ history }: { history: Data["history"] }) {
  const list = [...history].reverse();
  const first = list[0]!;
  const last = list.at(-1)!;
  const diff = last.score - first.score;
  return (
    <div className="rounded-2xl bg-secondary/60 p-4">
      <div className="flex items-center justify-between text-[13px]">
        <span className="font-semibold">Udvikling</span>
        <span className={diff > 0 ? "text-emerald-700" : diff < 0 ? "text-red-700" : "text-muted-foreground"}>
          {diff > 0 ? `+${diff} point` : diff < 0 ? `${diff} point` : "Uændret"} siden {new Date(first.createdAt).toLocaleDateString("da-DK", { day: "numeric", month: "short" })}
        </span>
      </div>
      <div className="mt-3 flex h-16 items-end gap-[2px]" role="img" aria-label={`Scoren gik fra ${first.score} til ${last.score}`}>
        {list.map((h) => (
          <div key={h.id} className="group relative flex-1" style={{ height: `${Math.max(4, h.score)}%` }}>
            <div className="h-full rounded-t-[4px] bg-primary/70 group-hover:bg-primary" />
            <span className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 whitespace-nowrap rounded-md bg-foreground px-2 py-1 text-[11px] text-background group-hover:block">{new Date(h.createdAt).toLocaleDateString("da-DK", { day: "numeric", month: "short" })}: {h.score}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

const ACTIONS = [
  { id: "call", label: "Opkald", icon: Phone },
  { id: "booking", label: "Bookinger", icon: CalendarCheck },
  { id: "form", label: "Beskeder", icon: MessageSquare },
  { id: "email", label: "Mails", icon: Mail },
  { id: "directions", label: "Find vej", icon: MapPin },
] as const;
const SOURCES = [
  { id: "search", label: "Søgemaskiner (Google m.fl.)" },
  { id: "social", label: "Sociale medier" },
  { id: "direct", label: "Direkte (link, bogmærke, QR-kode)" },
  { id: "other", label: "Andre hjemmesider" },
] as const;

function StatsView({ stats, slug, days }: { stats: Stats; slug: string; days: number }) {
  const contacts = Object.values(stats.actions).reduce((a, b) => a + b, 0);
  const change = stats.previousVisitors ? Math.round(((stats.visitors - stats.previousVisitors) / stats.previousVisitors) * 100) : null;
  const pageName = (p: string) => {
    const rest = p.replace(new RegExp(`^/site/${slug}`), "").replace(/^\//, "");
    return rest ? decodeURIComponent(rest).replace(/-/g, " ") : "Forside";
  };
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Tile label="Besøgende" value={nf(stats.visitors)} note={change === null ? `Seneste ${days} dage` : <span className={`inline-flex items-center gap-1 ${change >= 0 ? "text-emerald-700" : "text-red-700"}`}>{change >= 0 ? <TrendingUp className="h-3.5 w-3.5" /> : <TrendingDown className="h-3.5 w-3.5" />}{change >= 0 ? "+" : ""}{change}% mod før</span>} />
        <Tile label="Sidevisninger" value={nf(stats.views)} note={stats.visitors ? `${(stats.views / stats.visitors).toLocaleString("da-DK", { maximumFractionDigits: 1 })} pr. besøgende` : "–"} />
        <Tile label="Tog kontakt" value={nf(contacts)} note={stats.visitors ? `${pct(contacts, stats.visitors)}% af de besøgende` : "–"} />
        <Tile label="Fra Google m.fl." value={nf(stats.sources.search)} note={stats.visitors ? `${pct(stats.sources.search, stats.visitors)}% af de besøgende` : "–"} />
      </div>

      <DayChart days={stats.days} />

      <div className="grid gap-6 md:grid-cols-2">
        <div>
          <h3 className="text-[14px] font-semibold">Hvor de kommer fra</h3>
          <ul className="mt-3 space-y-3">
            {SOURCES.map((s) => <Bar key={s.id} label={s.label} value={stats.sources[s.id]} total={stats.visitors} />)}
          </ul>
          {stats.referrers.length > 0 && (
            <p className="mt-3 text-[13px] text-muted-foreground">Mest fra: {stats.referrers.map((r) => `${r.host} (${r.visitors})`).join(", ")}</p>
          )}
        </div>
        <div>
          <h3 className="text-[14px] font-semibold">Tog kontakt</h3>
          <ul className="mt-3 space-y-2">
            {ACTIONS.map((a) => (
              <li key={a.id} className="flex items-center gap-3 text-[14px]">
                <a.icon className="h-4 w-4 text-muted-foreground" />
                <span className="flex-1">{a.label}</span>
                <span className="font-semibold tabular-nums">{nf(stats.actions[a.id])}</span>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="text-[14px] font-semibold">Mest sete sider</h3>
          {stats.pages.length ? (
            <ul className="mt-3 space-y-3">
              {stats.pages.map((p) => <Bar key={p.path} label={pageName(p.path)} value={p.views} total={stats.views} />)}
            </ul>
          ) : (
            <p className="mt-3 text-[14px] text-muted-foreground">Ingen besøg endnu.</p>
          )}
        </div>
        <div>
          <h3 className="text-[14px] font-semibold">Enheder</h3>
          <ul className="mt-3 space-y-2">
            {([["mobile", "Mobil", Smartphone], ["desktop", "Computer", Monitor], ["tablet", "Tablet", Tablet]] as const).map(([id, label, Icon]) => (
              <li key={id} className="flex items-center gap-3 text-[14px]">
                <Icon className="h-4 w-4 text-muted-foreground" />
                <span className="flex-1">{label}</span>
                <span className="tabular-nums text-muted-foreground">{pct(stats.devices[id], stats.visitors)}%</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

function Tile({ label, value, note }: { label: string; value: string; note: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-border p-4">
      <p className="text-[13px] text-muted-foreground">{label}</p>
      <p className="mt-1 font-display text-2xl font-bold tabular-nums">{value}</p>
      <p className="mt-0.5 text-[12px] text-muted-foreground">{note}</p>
    </div>
  );
}

function Bar({ label, value, total }: { label: string; value: number; total: number }) {
  return (
    <li>
      <div className="flex justify-between gap-3 text-[14px]"><span className="truncate">{label}</span><span className="shrink-0 tabular-nums font-semibold">{nf(value)}</span></div>
      <div className="mt-1 h-2 overflow-hidden rounded-full bg-secondary"><div className="h-full rounded-full bg-primary" style={{ width: `${total ? Math.max(value ? 2 : 0, (value / total) * 100) : 0}%` }} /></div>
    </li>
  );
}

// Visitors per day: one bar a day, the number on hover (and in the table for screen readers).
function DayChart({ days }: { days: Stats["days"] }) {
  const max = Math.max(1, ...days.map((d) => d.visitors));
  const label = (day: string) => new Date(`${day}T12:00:00`).toLocaleDateString("da-DK", { day: "numeric", month: "short" });
  return (
    <figure>
      <figcaption className="mb-2 flex items-baseline justify-between text-[13px]"><span className="font-semibold">Besøgende pr. dag</span><span className="text-muted-foreground">Højst {nf(max)}</span></figcaption>
      <div className="relative h-40 border-b border-border" aria-hidden="true">
        <div className="absolute inset-x-0 top-0 border-t border-dashed border-border" />
        <div className="flex h-full items-end gap-[2px]">
          {days.map((d) => (
            <div key={d.day} className="group relative flex h-full flex-1 items-end">
              <div className="w-full rounded-t-[4px] bg-primary/80 transition group-hover:bg-primary" style={{ height: `${(d.visitors / max) * 100}%`, minHeight: d.visitors ? 3 : 0 }} />
              <span className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 whitespace-nowrap rounded-md bg-foreground px-2 py-1 text-[11px] text-background group-hover:block">{label(d.day)}: {nf(d.visitors)} besøgende, {nf(d.views)} visninger</span>
            </div>
          ))}
        </div>
      </div>
      <div className="mt-1 flex justify-between text-[12px] text-muted-foreground"><span>{label(days[0]!.day)}</span><span>{label(days.at(-1)!.day)}</span></div>
      <table className="sr-only">
        <caption>Besøgende pr. dag</caption>
        <tbody>{days.map((d) => <tr key={d.day}><td>{d.day}</td><td>{d.visitors}</td></tr>)}</tbody>
      </table>
    </figure>
  );
}
