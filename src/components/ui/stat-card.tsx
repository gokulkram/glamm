import Link from "next/link";
import type { LucideIcon } from "lucide-react";

export const STAT_COLORS = {
  blue: { bg: "bg-blue-50", border: "border-blue-300", icon: "bg-blue-100 text-blue-600", label: "text-blue-700" },
  green: { bg: "bg-green-50", border: "border-green-300", icon: "bg-green-100 text-green-600", label: "text-green-700" },
  purple: { bg: "bg-purple-50", border: "border-purple-300", icon: "bg-purple-100 text-purple-600", label: "text-purple-700" },
  amber: { bg: "bg-amber-50", border: "border-amber-300", icon: "bg-amber-100 text-amber-600", label: "text-amber-700" },
  pink: { bg: "bg-pink-50", border: "border-pink-300", icon: "bg-pink-100 text-pink-600", label: "text-pink-700" },
  teal: { bg: "bg-teal-50", border: "border-teal-300", icon: "bg-teal-100 text-teal-600", label: "text-teal-700" },
  rose: { bg: "bg-rose-50", border: "border-rose-300", icon: "bg-rose-100 text-rose-600", label: "text-rose-700" },
  indigo: { bg: "bg-indigo-50", border: "border-indigo-300", icon: "bg-indigo-100 text-indigo-600", label: "text-indigo-700" },
} as const;

export type StatColor = keyof typeof STAT_COLORS;

export function StatCard({
  icon: Icon,
  label,
  value,
  color,
  href,
  description,
}: {
  icon: LucideIcon;
  label: string;
  value: string | number;
  color: StatColor;
  /** When set, the whole card links to this detail page (e.g. a filtered list). */
  href?: string;
  /** Optional short caption under the value, e.g. "Completed sales". */
  description?: string;
}) {
  const c = STAT_COLORS[color];
  const className = `flex flex-col items-center rounded-xl border-2 text-center ${c.border} ${c.bg} p-5 ${
    href ? "transition-transform hover:-translate-y-0.5 hover:shadow-sm" : ""
  }`;
  const content = (
    <>
      <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${c.icon}`}>
        <Icon size={18} />
      </div>
      <p className={`mt-3 text-xs font-medium uppercase tracking-wide ${c.label}`}>{label}</p>
      <p className="mt-1 text-3xl font-bold text-navy-900">{value}</p>
      {description && <p className="mt-1 text-xs text-navy-500">{description}</p>}
    </>
  );

  if (href) {
    return (
      <Link href={href} className={className}>
        {content}
      </Link>
    );
  }

  return <div className={className}>{content}</div>;
}
