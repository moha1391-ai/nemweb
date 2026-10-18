import type { CSSProperties } from "react";
import { Phone, Mail, MapPin, Star } from "lucide-react";
import type { Section, Site } from "@/lib/site";

/*
 * Renders structured site data with a fixed set of components.
 * Colors come from the customer's own theme data, so they are applied
 * through scoped CSS variables rather than the builder's design tokens.
 */

const FONTS: Record<Site["theme"]["font"], string> = {
  grotesk: '"Bricolage Grotesque", system-ui, sans-serif',
  serif: '"Fraunces", Georgia, serif',
  rounded: '"Nunito", system-ui, sans-serif',
};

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
  const vars = {
    "--s-primary": t.primary,
    "--s-bg": t.background,
    "--s-fg": t.foreground,
    "--s-surface": t.surface,
    "--s-radius": `${t.radius}px`,
    fontFamily: FONTS[t.font],
    background: t.background,
    color: t.foreground,
  } as CSSProperties;
  const nav = site.pages.filter((p) => p.enabled && p.title !== "Forside");

  return (
    <div style={vars} className="@container min-h-full">
      <header className="flex items-center justify-between gap-4 px-6 py-4 @3xl:px-12">
        <span className="text-lg font-bold">{site.business.name}</span>
        <nav className="hidden gap-6 text-sm opacity-80 @2xl:flex">
          {nav.map((p) => (
            <span key={p.id}>{p.title}</span>
          ))}
        </nav>
        <span className="rounded-[var(--s-radius)] bg-[var(--s-primary)] px-4 py-2 text-sm font-semibold text-[#fff]">
          {site.business.phone || "Kontakt"}
        </span>
      </header>
      {site.sections.map((s) => (
        <div
          key={s.id}
          onClick={onSelect ? () => onSelect(s.id) : undefined}
          className={
            onSelect
              ? `relative cursor-pointer outline-offset-[-3px] transition ${selectedId === s.id ? "outline outline-2 outline-[var(--s-primary)]" : "hover:outline hover:outline-1 hover:outline-[var(--s-primary)]/50"}`
              : ""
          }
        >
          <SectionView s={s} site={site} compact={compact} />
        </div>
      ))}
      <footer className="border-t border-current/10 px-6 py-8 text-sm opacity-70 @3xl:px-12">
        © {new Date().getFullYear()} {site.business.name} · {site.business.location}
      </footer>
    </div>
  );
}

function Btn({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-block rounded-[var(--s-radius)] bg-[var(--s-primary)] px-6 py-3 font-semibold text-[#fff]">
      {children}
    </span>
  );
}

function SectionView({ s, site, compact }: { s: Section; site: Site; compact?: boolean | undefined }) {
  const pad = compact ? "px-6 py-10" : "px-6 py-16 @3xl:px-12 @3xl:py-24";
  switch (s.type) {
    case "hero": {
      const layout = site.theme.heroLayout;
      if (layout === "full")
        return (
          <section className="relative isolate min-h-[28rem] overflow-hidden">
            {s.image && <img src={s.image} alt={s.heading} className="absolute inset-0 -z-10 h-full w-full object-cover" />}
            <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/80 via-black/40 to-black/10" />
            <div className={`${pad} flex min-h-[28rem] max-w-3xl flex-col justify-end`} style={{ color: "#fff" }}>
              <h1 className="text-4xl font-bold leading-tight @3xl:text-6xl">{s.heading}</h1>
              <p className="mt-4 max-w-xl text-lg opacity-90">{s.body}</p>
              {s.ctaLabel && <div className="mt-8"><Btn>{s.ctaLabel}</Btn></div>}
            </div>
          </section>
        );
      if (layout === "centered")
        return (
          <section className={`${pad} text-center`}>
            <h1 className="mx-auto max-w-3xl text-4xl font-bold leading-tight @3xl:text-6xl">{s.heading}</h1>
            <p className="mx-auto mt-5 max-w-xl text-lg opacity-75">{s.body}</p>
            {s.ctaLabel && <div className="mt-8"><Btn>{s.ctaLabel}</Btn></div>}
            {s.image && <img src={s.image} alt={s.heading} className="mx-auto mt-12 aspect-[16/8] w-full max-w-5xl rounded-[var(--s-radius)] object-cover" />}
          </section>
        );
      return (
        <section className={`${pad} grid items-center gap-10 @3xl:grid-cols-2`}>
          <div>
            <h1 className="text-4xl font-bold leading-tight @3xl:text-5xl">{s.heading}</h1>
            <p className="mt-5 text-lg opacity-75">{s.body}</p>
            {s.ctaLabel && <div className="mt-8"><Btn>{s.ctaLabel}</Btn></div>}
          </div>
          {s.image && <img src={s.image} alt={s.heading} className="aspect-[4/3] w-full rounded-[var(--s-radius)] object-cover" />}
        </section>
      );
    }
    case "services":
      return (
        <section className={`${pad} bg-[var(--s-surface)]`}>
          <h2 className="text-3xl font-bold">{s.heading}</h2>
          <p className="mt-2 opacity-70">{s.body}</p>
          <div className="mt-10 grid gap-5 @2xl:grid-cols-3">
            {s.items?.map((it, i) => (
              <div key={i} className="rounded-[var(--s-radius)] border border-current/10 bg-[var(--s-bg)] p-6">
                <div className="mb-4 h-1 w-10 bg-[var(--s-primary)]" />
                <h3 className="text-lg font-semibold">{it.title}</h3>
                <p className="mt-2 text-sm opacity-75">{it.text}</p>
              </div>
            ))}
          </div>
        </section>
      );
    case "about":
      return (
        <section className={`${pad} grid items-center gap-10 @3xl:grid-cols-[1fr_1.2fr]`}>
          {s.image && <img src={s.image} alt={s.heading} loading="lazy" className="aspect-square w-full rounded-[var(--s-radius)] object-cover grayscale-[30%]" />}
          <div>
            <h2 className="text-3xl font-bold">{s.heading}</h2>
            <p className="mt-4 text-lg leading-relaxed opacity-80">{s.body}</p>
          </div>
        </section>
      );
    case "gallery":
      return (
        <section className={pad}>
          <h2 className="text-3xl font-bold">{s.heading}</h2>
          <p className="mt-2 opacity-70">{s.body}</p>
          <div className="mt-8 grid grid-cols-2 gap-3 @3xl:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <img key={i} src={s.image} alt={`${s.heading} ${i + 1}`} loading="lazy" className="aspect-square w-full rounded-[var(--s-radius)] object-cover" style={{ objectPosition: `${i * 30}% 50%` }} />
            ))}
          </div>
        </section>
      );
    case "testimonials":
      return (
        <section className={`${pad} bg-[var(--s-surface)]`}>
          <h2 className="text-3xl font-bold">{s.heading}</h2>
          <div className="mt-8 grid gap-5 @2xl:grid-cols-2">
            {s.items?.map((it, i) => (
              <figure key={i} className="rounded-[var(--s-radius)] bg-[var(--s-bg)] p-6">
                <div className="flex gap-0.5 text-[var(--s-primary)]">{[...Array(5)].map((_, j) => <Star key={j} className="h-4 w-4 fill-current" />)}</div>
                <blockquote className="mt-3 text-lg">“{it.text}”</blockquote>
                <figcaption className="mt-3 text-sm opacity-60">— {it.title}</figcaption>
              </figure>
            ))}
          </div>
        </section>
      );
    case "pricing":
      return (
        <section className={pad}>
          <h2 className="text-3xl font-bold">{s.heading}</h2>
          <p className="mt-2 opacity-70">{s.body}</p>
          <div className="mt-8 grid gap-5 @2xl:grid-cols-3">
            {s.items?.map((it, i) => (
              <div key={i} className="rounded-[var(--s-radius)] border border-current/15 p-6">
                <h3 className="font-semibold">{it.title}</h3>
                <p className="mt-3 text-2xl font-bold text-[var(--s-primary)]">{it.text}</p>
              </div>
            ))}
          </div>
        </section>
      );
    case "cta":
      return (
        <section className={pad}>
          <div className="rounded-[var(--s-radius)] bg-[var(--s-primary)] p-10 text-center text-[var(--s-bg)]">
            <h2 className="text-3xl font-bold">{s.heading}</h2>
            <p className="mx-auto mt-3 max-w-lg opacity-90">{s.body}</p>
            {s.ctaLabel && <span className="mt-6 inline-block rounded-[var(--s-radius)] bg-[var(--s-bg)] px-6 py-3 font-semibold text-[var(--s-primary)]">{s.ctaLabel}</span>}
          </div>
        </section>
      );
    case "contact":
      return (
        <section className={`${pad} grid gap-10 @3xl:grid-cols-2`}>
          <div>
            <h2 className="text-3xl font-bold">{s.heading}</h2>
            <p className="mt-2 opacity-70">{s.body}</p>
            <ul className="mt-6 space-y-3">
              {site.business.phone && <li className="flex items-center gap-3"><Phone className="h-4 w-4" />{site.business.phone}</li>}
              {site.business.email && <li className="flex items-center gap-3"><Mail className="h-4 w-4" />{site.business.email}</li>}
              {site.business.location && <li className="flex items-center gap-3"><MapPin className="h-4 w-4" />{site.business.location}</li>}
            </ul>
          </div>
          <div className="space-y-3 rounded-[var(--s-radius)] bg-[var(--s-surface)] p-6">
            {["Navn", "E-mail", "Besked"].map((f) => (
              <div key={f} className={`rounded-[var(--s-radius)] border border-current/15 bg-[var(--s-bg)] px-4 py-3 text-sm opacity-60 ${f === "Besked" ? "h-24" : ""}`}>{f}</div>
            ))}
            <Btn>Send besked</Btn>
          </div>
        </section>
      );
  }
}
