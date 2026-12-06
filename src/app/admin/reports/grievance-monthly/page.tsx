import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getGrievanceOfficerContact, getSettingStrings } from "@/lib/settings";
import {
  PENDING_STATUSES,
  OVERDUE_DAYS,
  DAY_MS,
  resolutionDays,
  average,
  formatDays,
  monthKey,
  monthLabel,
} from "@/lib/complaint-reports";
import { ReportPage, ReportTable } from "@/components/admin/report-page";
import { PrintButton } from "@/components/admin/print-button";

const MONTHS = 12;

export default async function MonthlyGrievanceReportPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/reports/grievance-monthly");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const start = new Date();
  start.setDate(1);
  start.setHours(0, 0, 0, 0);
  start.setMonth(start.getMonth() - (MONTHS - 1));

  const [complaints, officer, company] = await Promise.all([
    prisma.supportTicket.findMany({
      where: { type: "COMPLAINT", OR: [{ createdAt: { gte: start } }, { resolvedAt: { gte: start } }] },
      select: { status: true, createdAt: true, updatedAt: true, resolvedAt: true },
    }),
    getGrievanceOfficerContact(),
    getSettingStrings(["company_legal_name", "company_brand_name"]),
  ]);
  const now = Date.now();

  const keys: string[] = [];
  for (let i = MONTHS - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(1);
    d.setMonth(d.getMonth() - i);
    keys.push(monthKey(d));
  }
  type Row = { received: number; resolved: number; withinLimit: number; stillPending: number; overdue: number; days: number[] };
  const rows = new Map<string, Row>(keys.map((k) => [k, { received: 0, resolved: 0, withinLimit: 0, stillPending: 0, overdue: 0, days: [] }]));

  for (const c of complaints) {
    const received = rows.get(monthKey(c.createdAt));
    if (received) {
      received.received++;
      if (PENDING_STATUSES.includes(c.status)) {
        received.stillPending++;
        if (now - c.createdAt.getTime() > OVERDUE_DAYS * DAY_MS) received.overdue++;
      }
    }
    const days = resolutionDays(c);
    if (days !== null) {
      const resolvedIn = rows.get(monthKey(c.resolvedAt ?? c.updatedAt));
      if (resolvedIn) {
        resolvedIn.resolved++;
        resolvedIn.days.push(days);
        if (days <= OVERDUE_DAYS) resolvedIn.withinLimit++;
      }
    }
  }

  const ordered = [...keys].reverse();
  const totals = ordered.reduce(
    (t, k) => {
      const r = rows.get(k)!;
      return { received: t.received + r.received, resolved: t.resolved + r.resolved, pending: t.pending + r.stillPending, overdue: t.overdue + r.overdue };
    },
    { received: 0, resolved: 0, pending: 0, overdue: 0 },
  );

  return (
    <ReportPage
      title="Monthly Grievance Report"
      intro={`Complaints received and resolved each month, last ${MONTHS} months.`}
    >
      <div className="mt-4 flex flex-wrap items-start justify-between gap-4 rounded-xl border border-navy-100 bg-white p-4 text-sm">
        <div className="text-navy-700">
          <p className="font-semibold text-navy-900">{company.company_legal_name ?? company.company_brand_name ?? "Digital Product Hub"}</p>
          <p>
            Grievance officer: {officer.name ?? "not yet configured"}
            {officer.email && ` · ${officer.email}`}
            {officer.phone && ` · ${officer.phone}`}
          </p>
          <p className="text-xs text-navy-500">Generated {new Date().toLocaleString("en-IN")}</p>
        </div>
        <PrintButton />
      </div>

      <ReportTable
        head={["Month", "Received", "Resolved", `Resolved ≤ ${OVERDUE_DAYS} days`, "Avg. resolution", "Still pending", "Overdue"]}
      >
        {ordered.map((k) => {
          const r = rows.get(k)!;
          return (
            <tr key={k} className="border-t border-navy-100">
              <td className="px-4 py-2 font-medium text-navy-900">{monthLabel(k)}</td>
              <td className="px-4 py-2 text-navy-700">{r.received}</td>
              <td className="px-4 py-2 text-navy-700">{r.resolved}</td>
              <td className="px-4 py-2 text-navy-700">{r.resolved ? `${r.withinLimit} (${Math.round((r.withinLimit / r.resolved) * 100)}%)` : "—"}</td>
              <td className="px-4 py-2 text-navy-700">{formatDays(average(r.days))}</td>
              <td className="px-4 py-2 text-navy-700">{r.stillPending}</td>
              <td className={`px-4 py-2 ${r.overdue ? "font-semibold text-rose-600" : "text-navy-700"}`}>{r.overdue}</td>
            </tr>
          );
        })}
        <tr className="border-t-2 border-navy-200 bg-navy-50 font-semibold">
          <td className="px-4 py-2 text-navy-900">Total</td>
          <td className="px-4 py-2 text-navy-900">{totals.received}</td>
          <td className="px-4 py-2 text-navy-900">{totals.resolved}</td>
          <td className="px-4 py-2" />
          <td className="px-4 py-2" />
          <td className="px-4 py-2 text-navy-900">{totals.pending}</td>
          <td className="px-4 py-2 text-navy-900">{totals.overdue}</td>
        </tr>
      </ReportTable>

      <p className="mt-4 text-xs text-navy-500">
        &quot;Received&quot; counts complaints by the month they were raised; &quot;Resolved&quot; by the month they were
        resolved. &quot;Still pending&quot; and &quot;Overdue&quot; are complaints raised that month that are open today.
      </p>
    </ReportPage>
  );
}
