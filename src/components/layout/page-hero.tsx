import type { CSSProperties, ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

/** Full class strings per theme (Tailwind needs them written out). */
const THEMES = {
  sky: { bg: "from-sky-600 via-indigo-600 to-blue-700", accent: "text-sky-200", blobA: "bg-cyan-300/30", blobB: "bg-indigo-300/30" },
  teal: { bg: "from-teal-500 via-emerald-600 to-cyan-700", accent: "text-amber-200", blobA: "bg-lime-300/30", blobB: "bg-cyan-300/30" },
  violet: { bg: "from-violet-600 via-purple-600 to-fuchsia-600", accent: "text-amber-200", blobA: "bg-pink-300/30", blobB: "bg-indigo-300/30" },
  green: { bg: "from-green-600 via-emerald-600 to-teal-700", accent: "text-amber-300", blobA: "bg-lime-300/30", blobB: "bg-sky-300/30" },
  rose: { bg: "from-rose-500 via-red-600 to-pink-700", accent: "text-rose-100", blobA: "bg-orange-300/30", blobB: "bg-pink-300/30" },
  purple: { bg: "from-purple-700 via-indigo-700 to-violet-800", accent: "text-amber-300", blobA: "bg-amber-300/25", blobB: "bg-fuchsia-300/30" },
  orange: { bg: "from-amber-500 via-orange-500 to-rose-500", accent: "text-yellow-100", blobA: "bg-yellow-200/40", blobB: "bg-rose-300/30" },
  pink: { bg: "from-pink-500 via-fuchsia-600 to-purple-700", accent: "text-pink-100", blobA: "bg-amber-200/30", blobB: "bg-violet-300/30" },
} as const;

export type HeroTheme = keyof typeof THEMES;

/** Full-width colourful page banner with an illustration and gentle motion. */
export function PageHero({
  theme,
  eyebrow,
  icon: Icon,
  title,
  highlight,
  subtitle,
  image,
  imageAlt = "",
  actions,
  stats,
}: {
  theme: HeroTheme;
  eyebrow: string;
  icon: LucideIcon;
  title: string;
  highlight?: string;
  subtitle: ReactNode;
  image: string;
  imageAlt?: string;
  actions?: ReactNode;
  stats?: { value: string; label: string }[];
}) {
  const t = THEMES[theme];
  return (
    <section className={`relative isolate overflow-hidden bg-gradient-to-br ${t.bg} animate-gradient text-white`}>
      <div aria-hidden="true" className={`animate-blob absolute -left-24 -top-24 -z-10 h-96 w-96 rounded-full ${t.blobA} blur-3xl`} />
      <div
        aria-hidden="true"
        className={`animate-blob absolute -bottom-32 right-0 -z-10 h-[28rem] w-[28rem] rounded-full ${t.blobB} blur-3xl`}
        style={{ animationDelay: "-6s" }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 opacity-[0.07] [background-image:radial-gradient(#fff_1px,transparent_1px)] [background-size:22px_22px]"
      />

      <div className="mx-auto grid w-full max-w-7xl items-center gap-5 px-4 py-5 sm:px-6 lg:grid-cols-[1.4fr_1fr] lg:px-10 lg:py-6">
        <div>
          <span className="reveal inline-flex items-center gap-1.5 rounded-full bg-white/15 px-4 py-1.5 text-xs font-bold uppercase tracking-wider ring-1 ring-inset ring-white/25 backdrop-blur">
            <Icon size={14} className={t.accent} /> {eyebrow}
          </span>
          <h1 className="reveal mt-3 text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl" style={{ "--d": "80ms" } as CSSProperties}>
            {title} {highlight && <span className={t.accent}>{highlight}</span>}
          </h1>
          <div className="reveal mt-2 max-w-xl text-sm text-white/85 sm:text-base" style={{ "--d": "160ms" } as CSSProperties}>
            {subtitle}
          </div>
          {actions && (
            <div className="reveal mt-4 flex flex-wrap gap-3" style={{ "--d": "240ms" } as CSSProperties}>
              {actions}
            </div>
          )}
          {stats && stats.length > 0 && (
            <dl className="reveal mt-4 flex flex-wrap gap-x-10 gap-y-3" style={{ "--d": "320ms" } as CSSProperties}>
              {stats.map((s) => (
                <div key={s.label}>
                  <dt className="text-xs font-medium uppercase tracking-wide text-white/70">{s.label}</dt>
                  <dd className="text-xl font-extrabold">{s.value}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>

        <div className="reveal relative" style={{ "--d": "200ms" } as CSSProperties}>
          <div aria-hidden="true" className="absolute inset-6 -z-10 bg-white/20 blur-2xl" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={image}
            alt={imageAlt}
            className="animate-float mx-auto aspect-[5/3] max-h-40 w-full max-w-[16rem] object-cover shadow-2xl ring-4 ring-white/30"
          />
        </div>
      </div>

    </section>
  );
}

/** Light hero-style primary/secondary buttons for use in `actions`. */
export const heroPrimaryBtn =
  "inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-navy-900 shadow-lg transition-all hover:-translate-y-0.5 hover:bg-amber-300 hover:shadow-xl";
export const heroSecondaryBtn =
  "inline-flex items-center gap-2 rounded-xl border border-white/40 bg-white/10 px-5 py-3 text-sm font-semibold text-white backdrop-blur transition-all hover:-translate-y-0.5 hover:bg-white/20";

/** Section wrapper used under the hero so every page lines up the same. */
export function PageSection({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-10 ${className}`}>{children}</section>;
}

export function SectionHeading({ eyebrow, title, subtitle }: { eyebrow?: string; title: string; subtitle?: string }) {
  return (
    <div className="reveal mx-auto max-w-2xl text-center">
      {eyebrow && <p className="text-xs font-bold uppercase tracking-widest text-indigo-600">{eyebrow}</p>}
      <h2 className="text-gradient mt-2 text-3xl font-extrabold tracking-tight">{title}</h2>
      {subtitle && <p className="mt-3 text-navy-600">{subtitle}</p>}
    </div>
  );
}

/** Inline style helper for staggered `.reveal` delays. */
export const delay = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties;
