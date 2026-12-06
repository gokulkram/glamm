import Link from "next/link";
import { ArrowLeft } from "lucide-react";

/** Shared frame for pages under Admin → Compliance: back link, title, intro. */
export function CompliancePage({
  title,
  intro,
  wide,
  children,
}: {
  title: string;
  intro?: React.ReactNode;
  wide?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="w-full px-4 py-12 sm:px-6 lg:px-10">
      <div className={wide ? "" : "mx-auto max-w-2xl"}>
        <Link href="/admin/compliance" className="flex items-center gap-1.5 text-sm font-medium text-navy-600 hover:text-navy-900">
          <ArrowLeft size={14} />
          Compliance
        </Link>
        <h1 className="mt-3 text-2xl font-semibold text-navy-900">{title}</h1>
        {intro && <p className="mt-1 text-sm text-navy-600">{intro}</p>}
        {children}
      </div>
    </div>
  );
}

export function SettingsCard({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <div className="mt-6 space-y-6 rounded-xl border border-navy-100 bg-white p-6 shadow-sm">
      {title && <h2 className="text-sm font-semibold text-navy-900">{title}</h2>}
      {children}
    </div>
  );
}
