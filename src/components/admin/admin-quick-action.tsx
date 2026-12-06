import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { ArrowRight } from "lucide-react";
import { STAT_COLORS, type StatColor } from "@/components/ui/stat-card";

export function AdminQuickAction({
  href,
  icon: Icon,
  color,
  title,
  description,
}: {
  href: string;
  icon: LucideIcon;
  color: StatColor;
  title: string;
  description: string;
}) {
  const c = STAT_COLORS[color];
  return (
    <Link
      href={href}
      className="card-hover group flex items-center gap-3 rounded-xl border border-navy-100 bg-white p-4 shadow-sm hover:border-navy-200"
    >
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${c.icon}`}>
        <Icon size={18} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-navy-900">{title}</p>
        <p className="truncate text-xs text-navy-500">{description}</p>
      </div>
      <ArrowRight size={14} className="shrink-0 text-navy-400 transition-transform group-hover:translate-x-0.5" />
    </Link>
  );
}
