import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { Wallet } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getChatContacts } from "@/lib/chat";
import { getMemberPayments } from "@/lib/member-payments";
import { MemberPageShell } from "@/components/dashboard/member-page-shell";
import { StatCard } from "@/components/ui/stat-card";

export default async function PaymentsPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/dashboard/payments");
  if (session.user.role === "SUPER_ADMIN") redirect("/admin");

  const { user } = session;
  const isMember = user.role === "MEMBER";

  const [treePlacement, teamContacts, { payments, totalReceived }] = await Promise.all([
    isMember ? prisma.treePlacement.findUnique({ where: { userId: user.id } }) : null,
    isMember ? getChatContacts(user.id) : [],
    getMemberPayments(user.id),
  ]);

  return (
    <MemberPageShell
      name={user.name}
      memberId={user.memberId}
      isMember={isMember}
      level={treePlacement?.level ?? null}
      teamContacts={teamContacts}
    >
      <h1 className="text-2xl font-semibold text-navy-900">Payments</h1>
      <p className="mt-1 text-sm text-navy-600">
        A record of payments the organization has made to you. Each entry below is recorded by an
        administrator — this is not an automatic or projected calculation.
      </p>

      <div className="mt-6 max-w-xs">
        <StatCard icon={Wallet} label="Total received to date" value={`₹${totalReceived.toLocaleString("en-IN")}`} color="green" />
      </div>

      <div className="mt-8 overflow-hidden rounded-2xl border border-navy-100 bg-white shadow-premium">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
          <thead className="bg-navy-50 text-left text-navy-500">
            <tr>
              <th className="px-4 py-3 font-medium">Transaction ID</th>
              <th className="px-4 py-3 font-medium">Date</th>
              <th className="px-4 py-3 font-medium">Amount</th>
              <th className="px-4 py-3 font-medium">Note</th>
            </tr>
          </thead>
          <tbody>
            {payments.map((p) => (
              <tr key={p.id} className="border-t border-navy-100">
                <td className="px-4 py-3 font-mono text-xs text-navy-700">{p.transactionId}</td>
                <td className="px-4 py-3 text-navy-700">{p.transactionDate.toLocaleDateString("en-IN")}</td>
                <td className="px-4 py-3 font-semibold text-navy-900">₹{Number(p.amount).toLocaleString("en-IN")}</td>
                <td className="px-4 py-3 text-navy-500">{p.note ?? "—"}</td>
              </tr>
            ))}
            {payments.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-6 text-center text-navy-500">
                  No payments recorded yet.
                </td>
              </tr>
            )}
          </tbody>
          </table>
        </div>
      </div>
    </MemberPageShell>
  );
}
