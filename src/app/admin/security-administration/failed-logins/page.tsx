import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { ArrowLeft } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const REASON_LABELS: Record<string, string> = {
  NOT_FOUND: "No account matches",
  WRONG_PASSWORD: "Wrong password",
  ACCOUNT_SUSPENDED_OR_INACTIVE: "Account suspended/inactive",
  RATE_LIMITED: "Too many attempts (rate limited)",
};

export default async function FailedLoginAttemptsPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/security-administration/failed-logins");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const attempts = await prisma.failedLoginAttempt.findMany({
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  return (
    <div className="w-full px-4 py-12 sm:px-6 lg:px-10">
      <Link href="/admin/security-administration" className="flex items-center gap-1.5 text-sm font-medium text-navy-600 hover:text-navy-900">
        <ArrowLeft size={14} />
        Security & Administration
      </Link>

      <h1 className="mt-3 text-2xl font-semibold text-navy-900">Failed Login Attempts</h1>
      <p className="mt-1 text-sm text-navy-600">
        Every rejected sign-in across the whole platform (not admin-specific) — the identifier is
        whatever was typed in and isn&apos;t necessarily a real account.
      </p>

      <div className="mt-6 overflow-hidden rounded-xl border border-navy-100">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
          <thead className="bg-navy-50 text-left text-navy-500">
            <tr>
              <th className="px-4 py-2 font-medium">Identifier typed</th>
              <th className="px-4 py-2 font-medium">IP address</th>
              <th className="px-4 py-2 font-medium">Reason</th>
              <th className="px-4 py-2 font-medium">Date &amp; time</th>
            </tr>
          </thead>
          <tbody>
            {attempts.map((a) => (
              <tr key={a.id} className="border-t border-navy-100">
                <td className="px-4 py-2 font-mono text-navy-900">{a.identifier}</td>
                <td className="px-4 py-2 font-mono text-xs text-navy-700">{a.ipAddress ?? "—"}</td>
                <td className="px-4 py-2 text-navy-700">{REASON_LABELS[a.reason] ?? a.reason}</td>
                <td className="px-4 py-2 text-navy-700">{a.createdAt.toLocaleString("en-IN")}</td>
              </tr>
            ))}
            {attempts.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-6 text-center text-navy-500">
                  No failed login attempts recorded yet.
                </td>
              </tr>
            )}
          </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
