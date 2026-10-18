import type { CSSProperties, ReactNode } from "react";
import { Phone, Mail, MapPin, MessageSquareQuote } from "lucide-react";
import type { Section, Site } from "@/lib/site";
import { artDataUri } from "@/lib/design/art";
import { readableOn } from "@/lib/design/color";
import { FONTS, googleFontsHref } from "@/lib/design/fonts";
import type { Design } from "@/lib/design/dna";

/*
 * Renders structured site data with a fixed set of components.
 * Colors and layout come from the customer's own design DNA (site.theme), so they are
 * applied through scoped CSS variables rather than the builder's design tokens.
 */

interface Ctx {
  site: Site;
  t: Design;
  compact: boolean;
  editing: boolean;
  pad: string;
  center: boolean;
}

// Cards on a surface-colored section use the page background so they stay visible.
function cardStyle(t: Design, onSurface = false): CSSProperties {
  switch (t.elevation) {
    case "shadow":
      return { background: "var(--s-bg)", boxShadow: "0 1px 2px rgb(0 0 0 / .06), 0 14px 32px -12px rgb(0 0 0 / .25)" };
    case "outline":
      return { background: "transparent", border: "1.5px solid color-mix(in srgb, var(--s-fg) 22%, transparent)" };
    case "brutal":
      return { background: "var(--s-bg)", border: "2px solid var(--s-fg)", boxShadow: "5px 5px 0 var(--s-fg)" };
    default:
      return onSurface ? { background: "var(--s-bg)", color: "var(--s-fg)" } : { background: "var(--s-surface)", color: "var(--s-on-surface)" };
  }
}

export function SiteRenderer({
  site,
  selectedId,
  onSelect,
  compact,
}: {
  site: Site;
  selectedId?: string | undefined;
  onSelect?: ((id: string) => void) | undefined;
  compact?: boolean | undefined;
}) {
  const t = site.theme;
  const font = FONTS[t.font];
  const ctx: Ctx = {
    site,
    t,
    compact: !!compact,
    editing: !!onSelect,
    center: t.align === "center",
    pad: compact
      ? "px-6 py-10"
      : { airy: "px-6 py-20 @3xl:px-14 @3xl:py-32", balanced: "px-6 py-16 @3xl:px-12 @3xl:py-24", compact: "px-6 py-12 @3xl:px-10 @3xl:py-16" }[t.density],
  };
  const vars = {
    "--s-primary": t.primary,
    "--s-on-primary": readableOn(t.primary),
    "--s-bg": t.background,
    "--s-fg": t.foreground,
    "--s-surface": t.surface,
    "--s-on-surface": readableOn(t.surface, "#141414", "#f5f5f5"),
    "--s-accent2": t.accent2,
    "--s-on-accent2": readableOn(t.accent2),
    "--s-radius": `${t.radius}px`,
    "--s-btn-radius": t.radius >= 24 ? "999px" : `${Math.min(t.radius, 14)}px`,
    "--s-head": `"${font.head}", ${font.serif ? "Georgia, serif" : "system-ui, sans-serif"}`,
    "--s-head-weight": font.headWeight,
    "--s-head-case": t.headCase === "upper" ? "uppercase" : "none",
    "--s-head-track": t.headCase === "upper" ? "0.01em" : "-0.02em",
    fontFamily: `"${font.body}", system-ui, sans-serif`,
    background: t.background,
    color: t.foreground,
  } as CSSProperties;
  const nav = site.pages.filter((p) => p.enabled && p.title !== "Forside");
  const sections = site.sections.filter((s) => ctx.editing || !isEmptyPublic(s));

  return (
    <div style={vars} className="site-root @container min-h-full">
      {/* React hoists this into <head>; each site only loads its own font pair. */}
      <link rel="stylesheet" href={googleFontsHref(t.font)} precedence="default" />
      <header className={`flex items-center justify-between gap-4 px-6 py-4 @3xl:px-12 ${t.heroLayout === "editorial" ? "border-b border-current/15" : ""}`}>
        <span className="s-head text-lg">{site.business.name}</span>
        <nav className="hidden gap-6 text-sm opacity-80 @2xl:flex">
          {nav.map((p) => (
            <span key={p.id}>{p.title}</span>
          ))}
        </nav>
        <Btn small>{site.business.phone || "Kontakt"}</Btn>
      </header>
      {sections.map((s, i) => (
        <div
          key={s.id}
          onClick={onSelect ? () => onSelect(s.id) : undefined}
          className={
            onSelect
              ? `relative cursor-pointer outline-offset-[-3px] transition ${selectedId === s.id ? "outline outline-2 outline-[var(--s-primary)]" : "hover:outline hover:outline-1 hover:outline-[var(--s-primary)]/50"}`
              : ""
          }
        >
          <SectionView s={s} ctx={ctx} index={i} />
        </div>
      ))}
      <footer className="border-t border-current/10 px-6 py-8 text-sm opacity-70 @3xl:px-12">
        © {new Date().getFullYear()} {site.business.name} · {site.business.location}
      </footer>
    </div>
  );
}

// Sections that would only show placeholders are left out of the public site.
function isEmptyPublic(s: Section) {
  return s.type === "testimonials" && !s.items?.length;
}

function Btn({ children, small, inverse }: { children: ReactNode; small?: boolean; inverse?: boolean }) {
  const t = inverse
    ? { background: "var(--s-on-primary)", color: "var(--s-primary)" }
    : { background: "var(--s-primary)", color: "var(--s-on-primary)" };
  return (
    <span className={`inline-block rounded-[var(--s-btn-radius)] font-semibold ${small ? "px-4 py-2 text-sm" : "px-6 py-3"}`} style={t}>
      {children}
    </span>
  );
}

// The customer's own photo when there is one, otherwise graphics generated in the site's style.
function Visual({ ctx, s, slot, w = 800, h = 600, className = "", style }: { ctx: Ctx; s: Section; slot: number; w?: number; h?: number; className?: string; style?: CSSProperties }) {
  const src = s.image || artDataUri(ctx.t.art, ctx.t, `${ctx.t.seed}|${s.type}|${slot}`, w, h);
  return <img src={src} alt={s.image ? s.heading : ""} loading="lazy" className={`w-full object-cover ${className}`} style={{ aspectRatio: `${w}/${h}`, borderRadius: "var(--s-radius)", ...style }} />;
}

function Heading({ ctx, s, eyebrow }: { ctx: Ctx; s: Section; eyebrow?: string }) {
  return (
    <div className={ctx.center ? "mx-auto max-w-2xl text-center" : "max-w-2xl"}>
      {eyebrow && <div className="mb-3 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--s-primary)]">{eyebrow}</div>}
      <h2 className="s-head text-3xl @3xl:text-4xl">{s.heading}</h2>
      {s.body && <p className="mt-3 opacity-70">{s.body}</p>}
    </div>
  );
}

function Placeholder({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <div className="flex items-center gap-3 rounded-[var(--s-radius)] border-2 border-dashed border-current/25 p-6 text-sm opacity-75">
      {icon}
      <span>{children}</span>
    </div>
  );
}

function SectionView({ s, ctx, index }: { s: Section; ctx: Ctx; index: number }) {
  const { pad, t } = ctx;
  switch (s.type) {
    case "hero":
      return <Hero s={s} ctx={ctx} />;
    case "services":
      return <Services s={s} ctx={ctx} />;
    case "about":
      return (
        <section className={`${pad} grid items-center gap-10 @3xl:grid-cols-[1fr_1.2fr]`}>
          <Visual ctx={ctx} s={s} slot={1} w={700} h={700} />
          <div>
            <h2 className="s-head text-3xl @3xl:text-4xl">{s.heading}</h2>
            <p className="mt-4 text-lg leading-relaxed opacity-80">{s.body}</p>
          </div>
        </section>
      );
    case "gallery":
      return (
        <section className={pad}>
          <Heading ctx={ctx} s={s} />
          <div className="mt-8 grid grid-cols-2 gap-3 @3xl:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <Visual key={i} ctx={ctx} s={s} slot={10 + i} w={600} h={i % 3 === 0 ? 760 : 600} style={s.image ? { objectPosition: `${i * 30}% 50%` } : {}} />
            ))}
          </div>
        </section>
      );
    case "testimonials":
      return (
        <section className={`${pad} bg-[var(--s-surface)] text-[var(--s-on-surface)]`}>
          <Heading ctx={ctx} s={s} />
          {!s.items?.length ? (
            <div className="mt-8">
              <Placeholder icon={<MessageSquareQuote className="h-5 w-5 shrink-0" />}>
                Tilføj rigtige udtalelser fra jeres kunder under "Punkter". Sektionen vises ikke på den udgivne side, før der er mindst én.
              </Placeholder>
            </div>
          ) : (
            <div className={`mt-8 grid gap-5 ${s.items.length > 1 ? "@2xl:grid-cols-2" : ""}`}>
              {s.items.map((it, i) => (
                <figure key={i} className="rounded-[var(--s-radius)] p-6" style={cardStyle(t, true)}>
                  <blockquote className="text-lg">“{it.text}”</blockquote>
                  <figcaption className="mt-3 text-sm opacity-60">{it.title}</figcaption>
                </figure>
              ))}
            </div>
          )}
        </section>
      );
    case "pricing":
      return (
        <section className={pad}>
          <Heading ctx={ctx} s={s} />
          <div className="mt-8 grid gap-5 @2xl:grid-cols-3">
            {s.items?.map((it, i) => (
              <div key={i} className="rounded-[var(--s-radius)] p-6" style={cardStyle(t)}>
                <h3 className="font-semibold">{it.title}</h3>
                {it.text ? (
                  <p className="mt-3 text-2xl font-bold text-[var(--s-primary)]">{it.text}</p>
                ) : ctx.editing ? (
                  <p className="mt-3 rounded border border-dashed border-current/30 px-2 py-1 text-sm opacity-70">Angiv pris</p>
                ) : (
                  <p className="mt-3 text-lg font-semibold opacity-80">Pris efter aftale</p>
                )}
              </div>
            ))}
          </div>
        </section>
      );
    case "cta":
      return (
        <section className={pad}>
          <div className={`rounded-[var(--s-radius)] p-10 ${index % 2 ? "text-center" : "grid gap-6 @3xl:grid-cols-[1.4fr_auto] @3xl:items-center"}`} style={{ background: "var(--s-primary)", color: "var(--s-on-primary)" }}>
            <div>
              <h2 className="s-head text-3xl">{s.heading}</h2>
              <p className={`mt-3 max-w-lg opacity-90 ${index % 2 ? "mx-auto" : ""}`}>{s.body}</p>
            </div>
            {s.ctaLabel && <div className={index % 2 ? "mt-6" : ""}><Btn inverse>{s.ctaLabel}</Btn></div>}
          </div>
        </section>
      );
    case "contact":
      return (
        <section className={`${pad} grid gap-10 @3xl:grid-cols-2`}>
          <div>
            <h2 className="s-head text-3xl">{s.heading}</h2>
            <p className="mt-2 opacity-70">{s.body}</p>
            <ul className="mt-6 space-y-3">
              {ctx.site.business.phone && <li className="flex items-center gap-3"><Phone className="h-4 w-4" />{ctx.site.business.phone}</li>}
              {ctx.site.business.email && <li className="flex items-center gap-3"><Mail className="h-4 w-4" />{ctx.site.business.email}</li>}
              {ctx.site.business.location && <li className="flex items-center gap-3"><MapPin className="h-4 w-4" />{ctx.site.business.location}</li>}
            </ul>
          </div>
          <div className="space-y-3 rounded-[var(--s-radius)] p-6" style={cardStyle(t)}>
            {["Navn", "E-mail", "Besked"].map((f) => (
              <div key={f} className={`rounded-[var(--s-btn-radius)] border border-current/15 bg-[var(--s-bg)] px-4 py-3 text-sm text-[var(--s-fg)] opacity-60 ${f === "Besked" ? "h-24 rounded-[min(var(--s-radius),14px)]" : ""}`}>{f}</div>
            ))}
            <Btn>Send besked</Btn>
          </div>
        </section>
      );
  }
}

function Hero({ s, ctx }: { s: Section; ctx: Ctx }) {
  const { pad, site, t } = ctx;
  const cta = s.ctaLabel && <div className="mt-8"><Btn>{s.ctaLabel}</Btn></div>;
  switch (t.heroLayout) {
    case "full":
      return (
        <section className="relative isolate min-h-[30rem] overflow-hidden">
          <Visual ctx={ctx} s={s} slot={0} w={1600} h={900} className="absolute inset-0 -z-10 h-full" style={{ aspectRatio: "auto", borderRadius: 0 }} />
          <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/80 via-black/50 to-black/25" />
          <div className={`${pad} flex min-h-[30rem] max-w-3xl flex-col justify-end`} style={{ color: "#fff" }}>
            <h1 className="s-head text-4xl leading-tight @3xl:text-6xl">{s.heading}</h1>
            <p className="mt-4 max-w-xl text-lg opacity-90">{s.body}</p>
            {cta}
          </div>
        </section>
      );
    case "centered":
      return (
        <section className={`${pad} text-center`}>
          <h1 className="s-head mx-auto max-w-3xl text-4xl leading-tight @3xl:text-6xl">{s.heading}</h1>
          <p className="mx-auto mt-5 max-w-xl text-lg opacity-75">{s.body}</p>
          {cta}
          <Visual ctx={ctx} s={s} slot={0} w={1400} h={600} className="mx-auto mt-12 max-w-5xl" />
        </section>
      );
    case "giant": {
      const longest = Math.max(6, ...s.heading.split(/\s+/).map((w) => w.length));
      return (
        <section className={ctx.compact ? "px-6 pt-10" : "px-6 pt-14 @3xl:px-12 @3xl:pt-20"}>
          <h1 className="s-head leading-[0.92]" style={{ fontSize: `min(${ctx.compact ? 3 : 7}rem, ${(100 / (longest * 0.68)).toFixed(2)}cqi)` }}>{s.heading}</h1>
          <div className="mt-8 grid gap-6 border-t-2 border-current pt-6 @3xl:grid-cols-[1.3fr_1fr_auto] @3xl:items-end">
            <p className="text-lg opacity-75">{s.body}</p>
            <p className="text-sm opacity-60">{site.business.location}</p>
            {s.ctaLabel && <Btn>{s.ctaLabel}</Btn>}
          </div>
          <Visual ctx={ctx} s={s} slot={0} w={1600} h={360} className="mt-10" style={{ borderRadius: 0 }} />
        </section>
      );
    }
    case "editorial":
      return (
        <section className={pad}>
          <div className="flex justify-between border-b border-current pb-3 text-xs uppercase tracking-[0.14em] opacity-80">
            <span>{site.business.name}</span>
            <span>{site.business.location}</span>
          </div>
          <h1 className="s-head mt-8 max-w-4xl text-4xl leading-tight @3xl:text-6xl" style={{ fontStyle: FONTS[t.font].serif ? "italic" : "normal" }}>{s.heading}</h1>
          <div className="mt-8 grid gap-10 @3xl:grid-cols-[1fr_1.4fr]">
            <div>
              <p className="text-lg opacity-75">{s.body}</p>
              {cta}
            </div>
            <Visual ctx={ctx} s={s} slot={0} w={1000} h={620} />
          </div>
        </section>
      );
    case "collage":
      return (
        <section className={`${pad} grid items-center gap-12 @3xl:grid-cols-2`}>
          <div>
            <h1 className="s-head text-4xl leading-tight @3xl:text-5xl">{s.heading}</h1>
            <p className="mt-5 text-lg opacity-75">{s.body}</p>
            {cta}
          </div>
          <div className="relative aspect-square">
            <Visual ctx={ctx} s={s} slot={0} w={600} h={700} className="absolute left-0 top-[6%] !w-[62%] -rotate-3 shadow-xl" />
            <Visual ctx={ctx} s={s} slot={1} w={600} h={600} className="absolute right-0 top-0 !w-[48%] rotate-[5deg] shadow-xl" />
            <Visual ctx={ctx} s={s} slot={2} w={700} h={520} className="absolute bottom-0 right-[10%] !w-[52%] -rotate-2 shadow-xl" />
          </div>
        </section>
      );
    default:
      return (
        <section className={`${pad} grid items-center gap-10 @3xl:grid-cols-2`}>
          <div>
            <h1 className="s-head text-4xl leading-tight @3xl:text-5xl">{s.heading}</h1>
            <p className="mt-5 text-lg opacity-75">{s.body}</p>
            {cta}
          </div>
          <Visual ctx={ctx} s={s} slot={0} w={800} h={640} />
        </section>
      );
  }
}

function Services({ s, ctx }: { s: Section; ctx: Ctx }) {
  const { pad, t } = ctx;
  const items = s.items ?? [];
  const num = (i: number) => String(i + 1).padStart(2, "0");
  const onSurface = !(t.servicesLayout === "cards" && t.elevation === "flat");
  let body: ReactNode;
  switch (t.servicesLayout) {
    case "numbered":
      body = (
        <ol className="mt-10 border-t border-current/20">
          {items.map((it, i) => (
            <li key={i} className="grid grid-cols-[3.5rem_1fr] gap-x-6 gap-y-1 border-b border-current/20 py-6 @3xl:grid-cols-[5rem_1fr_1.4fr]">
              <span className="s-head text-2xl text-[var(--s-primary)]">{num(i)}</span>
              <h3 className="text-lg font-semibold">{it.title}</h3>
              <p className="col-start-2 opacity-75 @3xl:col-start-3">{it.text}</p>
            </li>
          ))}
        </ol>
      );
      break;
    case "zigzag":
      body = (
        <div className="mt-12 grid gap-12">
          {items.slice(0, 4).map((it, i) => (
            <article key={i} className="grid items-center gap-8 @3xl:grid-cols-2">
              <div className={i % 2 ? "@3xl:order-2" : ""}>
                <Visual ctx={ctx} s={s} slot={20 + i} w={800} h={520} />
              </div>
              <div>
                <div className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--s-primary)]">{num(i)}</div>
                <h3 className="s-head mt-2 text-2xl @3xl:text-3xl">{it.title}</h3>
                <p className="mt-3 text-lg opacity-75">{it.text}</p>
              </div>
            </article>
          ))}
        </div>
      );
      break;
    case "bento":
      body = (
        <div className="mt-10 grid gap-4 @3xl:grid-cols-4">
          {items.map((it, i) => (
            <div
              key={i}
              className={`flex flex-col justify-end rounded-[var(--s-radius)] p-6 ${i === 0 ? "@3xl:col-span-2 @3xl:row-span-2 min-h-56" : "min-h-40"}`}
              style={i === 0 ? { background: "var(--s-primary)", color: "var(--s-on-primary)" } : cardStyle(t, true)}
            >
              <h3 className={`font-semibold ${i === 0 ? "s-head text-3xl" : "text-lg"}`}>{it.title}</h3>
              <p className="mt-2 text-sm opacity-80">{it.text}</p>
            </div>
          ))}
          <div className="hidden overflow-hidden rounded-[var(--s-radius)] @3xl:block">
            <Visual ctx={ctx} s={s} slot={30} w={500} h={400} className="h-full" style={{ borderRadius: 0, aspectRatio: "auto" }} />
          </div>
        </div>
      );
      break;
    case "columns":
      body = (
        <div className="mt-10 grid gap-10 @2xl:grid-cols-3">
          {items.map((it, i) => (
            <article key={i} className="border-t-[3px] border-[var(--s-primary)] pt-5">
              <h3 className="text-lg font-semibold">{it.title}</h3>
              <p className="mt-2 opacity-75">{it.text}</p>
            </article>
          ))}
        </div>
      );
      break;
    default:
      body = (
        <div className="mt-10 grid gap-5 @2xl:grid-cols-3">
          {items.map((it, i) => (
            <div key={i} className="rounded-[var(--s-radius)] p-6" style={cardStyle(t, onSurface)}>
              <img src={artDataUri(t.art, t, `${t.seed}|icon|${i}`, 80, 80)} alt="" className="mb-4 h-11 w-11 rounded-[min(var(--s-radius),12px)]" />
              <h3 className="text-lg font-semibold">{it.title}</h3>
              <p className="mt-2 text-sm opacity-75">{it.text}</p>
            </div>
          ))}
        </div>
      );
  }
  return (
    <section className={`${pad} ${onSurface ? "bg-[var(--s-surface)] text-[var(--s-on-surface)]" : ""}`}>
      <Heading ctx={ctx} s={s} eyebrow="Ydelser" />
      {body}
    </section>
  );
}

