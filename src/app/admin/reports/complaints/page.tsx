import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  complaintWhere,
  resolutionDays,
  formatDays,
  DAY_MS,
  OVERDUE_DAYS,
  PENDING_STATUSES,
  type ComplaintFilter,
} from "@/lib/complaint-reports";
import { ReportPage, ReportTable } from "@/components/admin/report-page";

const TABS: { key: ComplaintFilter; label: string; title: string }[] = [
  { key: "all", label: "Total", title: "Total Complaints" },
  { key: "pending", label: "Pending", title: "Pending Complaints" },
  { key: "resolved", label: "Resolved", title: "Resolved Complaints" },
  { key: "overdue", label: "Overdue", title: "Overdue Complaints" },
];

export default async function ComplaintsReportPage({ searchParams }: { searchParams: Promise<{ filter?: string }> }) {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/reports/complaints");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const { filter: rawFilter } = await searchParams;
  const filter: ComplaintFilter = TABS.some((t) => t.key === rawFilter) ? (rawFilter as ComplaintFilter) : "all";
  const now = new Date();

  const [counts, complaints] = await Promise.all([
    Promise.all(TABS.map((t) => prisma.supportTicket.count({ where: complaintWhere(t.key, now) }))),
    prisma.supportTicket.findMany({
      where: complaintWhere(filter, now),
      include: { user: { select: { memberId: true, name: true } }, product: { select: { name: true } } },
      orderBy: { createdAt: filter === "overdue" ? "asc" : "desc" },
      take: 200,
    }),
  ]);
  const tab = TABS.find((t) => t.key === filter)!;

  return (
    <ReportPage
      title={tab.title}
      intro={`Support tickets members tagged as a complaint. Overdue = still open after ${OVERDUE_DAYS} days.`}
    >
      <div className="mt-6 flex flex-wrap gap-2">
        {TABS.map((t, i) => (
          <Link
            key={t.key}
            href={`/admin/reports/complaints?filter=${t.key}`}
            className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
              t.key === filter ? "bg-navy-900 text-white" : "bg-navy-50 text-navy-700 hover:bg-navy-100"
            }`}
          >
            {t.label} <span className="ml-1 opacity-70">{counts[i]}</span>
          </Link>
        ))}
      </div>

      <ReportTable
        head={["Subject", "Member", "Product", "Status", "Opened", filter === "resolved" ? "Resolution time" : "Age"]}
        empty={complaints.length === 0}
      >
        {complaints.map((c) => {
          const ageDays = (now.getTime() - c.createdAt.getTime()) / DAY_MS;
          const pending = PENDING_STATUSES.includes(c.status);
          return (
            <tr key={c.id} className="border-t border-navy-100">
              <td className="px-4 py-2">
                <Link href={`/admin/tickets/${c.id}`} className="text-navy-900 underline">
                  {c.subject}
                </Link>
              </td>
              <td className="px-4 py-2 text-navy-700">
                {c.user.memberId} <span className="text-navy-400">· {c.user.name}</span>
              </td>
              <td className="px-4 py-2 text-navy-700">{c.product?.name ?? "—"}</td>
              <td className="px-4 py-2 text-navy-700">{c.status}</td>
              <td className="px-4 py-2 text-navy-700">{c.createdAt.toLocaleDateString("en-IN")}</td>
              <td className={`px-4 py-2 ${pending && ageDays > OVERDUE_DAYS ? "font-semibold text-rose-600" : "text-navy-700"}`}>
                {pending ? formatDays(ageDays) : formatDays(resolutionDays(c))}
              </td>
            </tr>
          );
        })}
      </ReportTable>
    </ReportPage>
  );
}
