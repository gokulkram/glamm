import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { ArrowLeft } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Button } from "@/components/ui/button";

export default async function ReferralIdManagementPage({
  searchParams,
}: {
  searchParams: Promise<{ member?: string }>;
}) {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/referral-management/id-management");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const { member } = await searchParams;
  const user = member
    ? await prisma.user.findUnique({
        where: { memberId: member.trim().toUpperCase() },
        select: { memberId: true, name: true, role: true, status: true },
      })
    : null;

  const referralLink = user ? `/register/referral?ref=${user.memberId}` : null;

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <Link href="/admin/referral-management" className="flex items-center gap-1.5 text-sm font-medium text-navy-600 hover:text-navy-900">
        <ArrowLeft size={14} />
        Referral Management
      </Link>

      <h1 className="mt-3 text-2xl font-semibold text-navy-900">Referral ID Management</h1>
      <p className="mt-1 text-sm text-navy-600">
        A member&apos;s Referral ID is their Member ID itself — there is no separate referral code issued,
        so there&apos;s nothing to generate or revoke here, only to look up and share.
      </p>

      <form className="mt-4 flex gap-2" action="/admin/referral-management/id-management">
        <input
          name="member"
          defaultValue={member}
          placeholder="DPH123456"
          className="rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />
        <Button type="submit">Look up</Button>
      </form>

      {member && !user && <p className="mt-6 text-navy-600">No member found for that Member ID.</p>}

      {user && (
        <div className="mt-6 rounded-xl border border-navy-100 bg-white p-6 shadow-sm">
          <p className="text-sm text-navy-900">
            {user.name} · {user.status} · {user.role}
          </p>
          <div className="mt-4">
            <p className="text-xs font-medium uppercase tracking-wide text-navy-500">Referral ID</p>
            <p className="mt-1 font-mono text-lg text-navy-900">{user.memberId}</p>
          </div>
          {user.role !== "MEMBER" || user.status !== "ACTIVE" ? (
            <p className="mt-3 text-xs text-amber-700">
              This referral link will currently be rejected at signup — only ACTIVE members can sponsor a referral.
            </p>
          ) : (
            <div className="mt-4">
              <p className="text-xs font-medium uppercase tracking-wide text-navy-500">Shareable referral link</p>
              <p className="mt-1 break-all font-mono text-sm text-navy-700">{referralLink}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
