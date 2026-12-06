import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { CheckCircle2, AlertTriangle, XCircle, ArrowRight } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { runComplianceAudit, type CheckStatus } from "@/lib/compliance-audit";
import { CompliancePage } from "@/components/admin/compliance-page";

const BADGE: Record<CheckStatus, { label: string; cls: string; Icon: typeof CheckCircle2 }> = {
  pass: { label: "OK", cls: "bg-green-100 text-green-700", Icon: CheckCircle2 },
  warn: { label: "Review", cls: "bg-amber-100 text-amber-700", Icon: AlertTriangle },
  fail: { label: "Action needed", cls: "bg-rose-100 text-rose-700", Icon: XCircle },
};

export default async function ComplianceAuditPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/compliance/audit");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const checks = await runComplianceAudit();
  const counts = { pass: 0, warn: 0, fail: 0 };
  for (const c of checks) counts[c.status]++;

  return (
    <CompliancePage
      title="Compliance Audit"
      intro="A live checklist built from this site's own data. It's a to-do list, not legal advice."
      wide
    >
      <div className="mt-6 flex flex-wrap gap-3 text-sm">
        <span className="rounded-full bg-green-100 px-3 py-1 font-medium text-green-700">{counts.pass} OK</span>
        <span className="rounded-full bg-amber-100 px-3 py-1 font-medium text-amber-700">{counts.warn} to review</span>
        <span className="rounded-full bg-rose-100 px-3 py-1 font-medium text-rose-700">{counts.fail} need action</span>
      </div>

      <div className="mt-4 overflow-hidden rounded-xl border border-navy-100 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-navy-50 text-left text-navy-500">
              <tr>
                <th className="px-4 py-2 font-medium">Area</th>
                <th className="px-4 py-2 font-medium">Check</th>
                <th className="px-4 py-2 font-medium">Result</th>
                <th className="px-4 py-2 font-medium">Status</th>
                <th className="px-4 py-2 font-medium" />
              </tr>
            </thead>
            <tbody>
              {checks.map((c) => {
                const b = BADGE[c.status];
                return (
                  <tr key={c.label} className="border-t border-navy-100">
                    <td className="px-4 py-3 text-navy-500">{c.area}</td>
                    <td className="px-4 py-3 font-medium text-navy-900">{c.label}</td>
                    <td className="px-4 py-3 text-navy-700">{c.detail}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${b.cls}`}>
                        <b.Icon size={13} />
                        {b.label}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {c.status !== "pass" && (
                        <Link href={c.fixHref} className="inline-flex items-center gap-1 whitespace-nowrap font-medium text-indigo-600 hover:underline">
                          Fix <ArrowRight size={13} />
                        </Link>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </CompliancePage>
  );
}
