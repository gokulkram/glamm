import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { ArrowLeft, CheckCircle2, XCircle } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function RewardReportPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/reports/rewards");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const [rules, silverApproved, goldenApproved, bonusApproved] = await Promise.all([
    prisma.rewardRule.findMany({ orderBy: { name: "asc" } }),
    prisma.silverPointLedger.count({ where: { status: "APPROVED" } }),
    prisma.goldenPointLedger.count({ where: { status: "APPROVED" } }),
    prisma.bonusPointLedger.count({ where: { status: "APPROVED" } }),
  ]);

  return (
    <div className="w-full px-4 py-12 sm:px-6 lg:px-10">
      <Link href="/admin/reports" className="flex items-center gap-1.5 text-sm font-medium text-navy-600 hover:text-navy-900">
        <ArrowLeft size={14} />
        Reports &amp; Analytics
      </Link>

      <h1 className="mt-3 text-2xl font-semibold text-navy-900">Reward Report</h1>
      <p className="mt-1 text-sm text-navy-600">Reward rules and how many Silver, Golden, and Bonus Point entries have been issued.</p>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-navy-100 bg-white p-5 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wide text-navy-500">Silver Points issued</p>
          <p className="mt-1 text-2xl font-semibold text-navy-900">{silverApproved}</p>
        </div>
        <div className="rounded-xl border border-navy-100 bg-white p-5 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wide text-navy-500">Golden Points issued</p>
          <p className="mt-1 text-2xl font-semibold text-navy-900">{goldenApproved}</p>
        </div>
        <div className="rounded-xl border border-navy-100 bg-white p-5 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wide text-navy-500">Bonus Points issued</p>
          <p className="mt-1 text-2xl font-semibold text-navy-900">{bonusApproved}</p>
        </div>
      </div>

      <section className="mt-8">
        <h2 className="text-lg font-semibold text-navy-900">Reward rules</h2>
        <div className="mt-3 overflow-hidden rounded-xl border border-navy-100">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
            <thead className="bg-navy-50 text-left text-navy-500">
              <tr>
                <th className="px-4 py-2 font-medium">Rule</th>
                <th className="px-4 py-2 font-medium">Status</th>
                <th className="px-4 py-2 font-medium">Legal review note</th>
              </tr>
            </thead>
            <tbody>
              {rules.map((r) => (
                <tr key={r.id} className="border-t border-navy-100">
                  <td className="px-4 py-2 text-navy-900">
                    {r.name} <span className="font-mono text-xs text-navy-400">{r.code}</span>
                  </td>
                  <td className="px-4 py-2">
                    <span
                      className={`flex w-fit items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium ${
                        r.isEnabled ? "bg-green-100 text-green-700" : "bg-navy-100 text-navy-600"
                      }`}
                    >
                      {r.isEnabled ? <CheckCircle2 size={11} /> : <XCircle size={11} />}
                      {r.isEnabled ? "Enabled" : "Disabled"}
                    </span>
                  </td>
                  <td className="px-4 py-2 text-xs text-navy-500">{r.legalReviewNote}</td>
                </tr>
              ))}
              {rules.length === 0 && (
                <tr>
                  <td colSpan={3} className="px-4 py-6 text-center text-navy-500">
                    No reward rules configured yet.
                  </td>
                </tr>
              )}
            </tbody>
            </table>
          </div>
        </div>
        <Link href="/admin/reward-rules" className="mt-3 inline-block text-sm font-medium text-indigo-600 hover:text-indigo-800">
          Manage reward rules →
        </Link>
      </section>
    </div>
  );
}
