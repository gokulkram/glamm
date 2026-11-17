import Link from "next/link";
import type { LucideIcon } from "lucide-react";

const COLOR_STYLES = {
  blue: { bg: "bg-blue-50/60 border-blue-100", icon: "bg-blue-500 text-white", label: "text-blue-600" },
  green: { bg: "bg-green-50/60 border-green-100", icon: "bg-green-500 text-white", label: "text-green-600" },
  purple: { bg: "bg-purple-50/60 border-purple-100", icon: "bg-purple-500 text-white", label: "text-purple-600" },
  amber: { bg: "bg-amber-50/60 border-amber-100", icon: "bg-amber-500 text-white", label: "text-amber-600" },
  pink: { bg: "bg-pink-50/60 border-pink-100", icon: "bg-pink-500 text-white", label: "text-pink-600" },
  teal: { bg: "bg-teal-50/60 border-teal-100", icon: "bg-teal-500 text-white", label: "text-teal-600" },
} as const;

export type MemberStatColor = keyof typeof COLOR_STYLES;

export function MemberStatCard({
  icon: Icon,
  label,
  value,
  caption,
  color,
  href,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  caption?: string;
  color: MemberStatColor;
  href?: string;
}) {
  const c = COLOR_STYLES[color];
  const content = (
    <div className={`flex items-center gap-3 rounded-xl border p-4 ${c.bg}`}>
      <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${c.icon}`}>
        <Icon size={20} />
      </span>
      <div className="min-w-0">
        <p className={`text-[11px] font-semibold uppercase tracking-wide ${c.label}`}>{label}</p>
        <p className="truncate text-lg font-bold text-navy-900">{value}</p>
        {caption && <p className="truncate text-xs text-navy-500">{caption}</p>}
      </div>
    </div>
  );

  if (href) {
    return (
      <Link href={href} className="block transition-transform hover:-translate-y-0.5">
        {content}
      </Link>
    );
  }
  return content;
}
