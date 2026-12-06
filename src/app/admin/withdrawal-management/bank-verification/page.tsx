import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { ArrowLeft } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { VerifyBankAccountButton } from "@/components/admin/verify-bank-account-button";

export default async function BankAccountVerificationPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/withdrawal-management/bank-verification");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const accounts = await prisma.bankAccountDetail.findMany({
    include: { user: { select: { id: true, memberId: true, name: true } } },
    orderBy: { updatedAt: "desc" },
  });

  return (
    <div className="w-full px-4 py-12 sm:px-6 lg:px-10">
      <Link href="/admin/withdrawal-management" className="flex items-center gap-1.5 text-sm font-medium text-navy-600 hover:text-navy-900">
        <ArrowLeft size={14} />
        Withdrawal Management
      </Link>

      <h1 className="mt-3 text-2xl font-semibold text-navy-900">Bank Account Verification</h1>
      <p className="mt-1 text-sm text-navy-600">
        Manually confirm each member&apos;s bank account looks legitimate before it&apos;s used for a
        payout — this is not an automated bank-API check.
      </p>

      <div className="mt-6 overflow-hidden rounded-xl border border-navy-100">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
          <thead className="bg-navy-50 text-left text-navy-500">
            <tr>
              <th className="px-4 py-2 font-medium">Member</th>
              <th className="px-4 py-2 font-medium">Account holder</th>
              <th className="px-4 py-2 font-medium">Account number</th>
              <th className="px-4 py-2 font-medium">IFSC</th>
              <th className="px-4 py-2 font-medium">Bank</th>
              <th className="px-4 py-2 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {accounts.map((a) => (
              <tr key={a.id} className="border-t border-navy-100">
                <td className="px-4 py-2 text-navy-900">
                  {a.user.memberId} <span className="text-navy-400">· {a.user.name}</span>
                </td>
                <td className="px-4 py-2 text-navy-700">{a.accountHolder}</td>
                <td className="px-4 py-2 font-mono text-xs text-navy-700">{a.accountNumber}</td>
                <td className="px-4 py-2 font-mono text-xs text-navy-700">{a.ifscCode}</td>
                <td className="px-4 py-2 text-navy-700">{a.bankName}</td>
                <td className="px-4 py-2">
                  <VerifyBankAccountButton userId={a.user.id} isVerified={a.isVerified} />
                </td>
              </tr>
            ))}
            {accounts.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-6 text-center text-navy-500">
                  No bank accounts on file yet.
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
