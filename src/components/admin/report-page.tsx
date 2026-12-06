import Link from "next/link";
import { ArrowLeft } from "lucide-react";

/** Shared frame for pages under Admin → Reports. */
export function ReportPage({ title, intro, children }: { title: string; intro?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="w-full px-4 py-12 sm:px-6 lg:px-10">
      <Link href="/admin/reports" className="flex items-center gap-1.5 text-sm font-medium text-navy-600 hover:text-navy-900 print:hidden">
        <ArrowLeft size={14} />
        Reports &amp; Analytics
      </Link>
      <h1 className="mt-3 text-2xl font-semibold text-navy-900">{title}</h1>
      {intro && <p className="mt-1 text-sm text-navy-600">{intro}</p>}
      {children}
    </div>
  );
}

export function MiniStat({ label, value, tone = "navy" }: { label: string; value: React.ReactNode; tone?: "navy" | "green" | "amber" | "rose" }) {
  const tones = {
    navy: "border-navy-100 bg-white",
    green: "border-green-200 bg-green-50",
    amber: "border-amber-200 bg-amber-50",
    rose: "border-rose-200 bg-rose-50",
  };
  return (
    <div className={`rounded-xl border p-4 ${tones[tone]}`}>
      <p className="text-xs font-medium uppercase tracking-wide text-navy-500">{label}</p>
      <p className="mt-1 text-2xl font-bold text-navy-900">{value}</p>
    </div>
  );
}

export function ReportTable({ head, children, empty, colSpan }: { head: string[]; children: React.ReactNode; empty?: boolean; colSpan?: number }) {
  return (
    <div className="mt-3 overflow-hidden rounded-xl border border-navy-100 bg-white">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-navy-50 text-left text-navy-500">
            <tr>
              {head.map((h) => (
                <th key={h} className="px-4 py-2 font-medium">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {children}
            {empty && (
              <tr>
                <td colSpan={colSpan ?? head.length} className="px-4 py-6 text-center text-navy-500">
                  Nothing to show yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
