import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { ArrowLeft } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

function maskEmail(email: string) {
  const [local, domain] = email.split("@");
  if (!domain || !local) return email;
  const visible = local.slice(0, 2);
  return `${visible}${"•".repeat(Math.max(local.length - 2, 2))}@${domain}`;
}

function maskMobile(mobile: string) {
  if (mobile.length <= 4) return mobile;
  return `${"•".repeat(mobile.length - 4)}${mobile.slice(-4)}`;
}

export default async function DuplicateReferralDetectionPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/referral-management/duplicate-detection");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const attempts = await prisma.duplicateReferralAttempt.findMany({
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  return (
    <div className="w-full px-4 py-12 sm:px-6 lg:px-10">
      <Link href="/admin/referral-management" className="flex items-center gap-1.5 text-sm font-medium text-navy-600 hover:text-navy-900">
        <ArrowLeft size={14} />
        Referral Management
      </Link>

      <h1 className="mt-3 text-2xl font-semibold text-navy-900">Duplicate Referral Detection</h1>
      <p className="mt-1 text-sm text-navy-600">
        The database already blocks a second account from reusing an existing email or mobile number —
        this list is every time a referral signup was rejected for exactly that reason, so a pattern of
        repeated attempts against one referral code stands out.
      </p>

      <div className="mt-6 overflow-hidden rounded-xl border border-navy-100">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
          <thead className="bg-navy-50 text-left text-navy-500">
            <tr>
              <th className="px-4 py-2 font-medium">Referral code used</th>
              <th className="px-4 py-2 font-medium">Attempted email</th>
              <th className="px-4 py-2 font-medium">Attempted mobile</th>
              <th className="px-4 py-2 font-medium">Date</th>
            </tr>
          </thead>
          <tbody>
            {attempts.map((a) => (
              <tr key={a.id} className="border-t border-navy-100">
                <td className="px-4 py-2 font-mono text-navy-900">{a.refCode}</td>
                <td className="px-4 py-2 font-mono text-xs text-navy-700">{maskEmail(a.attemptedEmail)}</td>
                <td className="px-4 py-2 font-mono text-xs text-navy-700">{maskMobile(a.attemptedMobile)}</td>
                <td className="px-4 py-2 text-navy-700">{a.createdAt.toLocaleString("en-IN")}</td>
              </tr>
            ))}
            {attempts.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-6 text-center text-navy-500">
                  No duplicate signup attempts recorded yet.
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
