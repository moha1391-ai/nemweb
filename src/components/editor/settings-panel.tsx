import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { safeUrl, type Site } from "@/lib/site";
import { Field } from "./content-panel";

type Update = (fn: (s: Site) => Site) => void;

function Group({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <div>
        <h3 className="text-sm font-semibold">{title}</h3>
        {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      </div>
      {children}
    </section>
  );
}

const Count = ({ n, max }: { n: number; max: number }) => <div className={`text-right text-xs ${n > max ? "text-destructive" : "text-muted-foreground"}`}>{n}/{max}</div>;

export function SettingsPanel({ site, update }: { site: Site; update: Update }) {
  const b = site.business;
  const setB = (patch: Partial<Site["business"]>) => update((s) => ({ ...s, business: { ...s.business, ...patch } }));
  const setSeo = (patch: Partial<Site["seo"]>) => update((s) => ({ ...s, seo: { ...s.seo, ...patch } }));
  const bookingBad = !!b.bookingUrl?.trim() && !safeUrl(b.bookingUrl);
  return (
    <div className="space-y-8">
      <Group title="Virksomheden" hint="Vises i toppen, i kontaktsektionen og i bunden af siden.">
        <Field label="Navn"><Input value={b.name} onChange={(e) => setB({ name: e.target.value })} /></Field>
        <Field label="Telefon"><Input value={b.phone} inputMode="tel" onChange={(e) => setB({ phone: e.target.value })} /></Field>
        <Field label="E-mail">
          <Input value={b.email} type="email" onChange={(e) => setB({ email: e.target.value })} />
          <p className="text-xs text-muted-foreground">Beskeder fra kontaktformularen sendes hertil{b.email ? "" : " (ellers til din login-mail)"}.</p>
        </Field>
        <Field label="By eller område"><Input value={b.location} onChange={(e) => setB({ location: e.target.value })} /></Field>
      </Group>

      <Group title="Booking" hint="Har I et bookingsystem? Så fører knapperne som “Book tid” og “Book bord” direkte dertil.">
        <Field label="Link til jeres booking">
          <Input value={b.bookingUrl ?? ""} placeholder="https://…" inputMode="url" onChange={(e) => setB({ bookingUrl: e.target.value })} aria-invalid={bookingBad} />
          {bookingBad ? (
            <p className="text-xs text-destructive">Linket skal starte med https://</p>
          ) : (
            <p className="text-xs text-muted-foreground">Fx fra Planway, Fresha, Booksy, DinnerBooking eller EasyTable. Uden link fører knapperne til kontaktformularen.</p>
          )}
        </Field>
      </Group>

      <Group title="Google og søgning" hint="Sådan ser siden ud i Google-søgninger.">
        <Field label="Sidetitel"><Input value={site.seo.title} onChange={(e) => setSeo({ title: e.target.value })} /><Count n={site.seo.title.length} max={60} /></Field>
        <Field label="Beskrivelse"><Textarea rows={3} value={site.seo.description} onChange={(e) => setSeo({ description: e.target.value })} /><Count n={site.seo.description.length} max={155} /></Field>
        <Field label="Adresse">
          <div className="flex items-center gap-1 text-sm"><Input value={site.seo.slug} onChange={(e) => setSeo({ slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "") })} /><span className="shrink-0 text-muted-foreground">.nemweb.dk</span></div>
        </Field>
        <div className="rounded-xl border border-border bg-card p-3">
          <div className="text-xs text-muted-foreground">Forhåndsvisning i Google</div>
          <div className="mt-1 truncate text-sm text-[#1a0dab]">{site.seo.title}</div>
          <div className="text-xs text-[#006621]">{site.seo.slug}.nemweb.dk</div>
          <div className="mt-1 line-clamp-2 text-xs">{site.seo.description}</div>
        </div>
      </Group>
    </div>
  );
}
