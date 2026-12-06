import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ACCOUNT_DELETION_SUBJECT } from "@/lib/compliance-audit";
import { CompliancePage } from "@/components/admin/compliance-page";

const DAY = 24 * 60 * 60 * 1000;

export default async function PrivacySettingsPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/compliance/privacy");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const requests = await prisma.supportTicket.findMany({
    where: { subject: ACCOUNT_DELETION_SUBJECT },
    include: { user: { select: { memberId: true, name: true } } },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  const now = Date.now();

  return (
    <CompliancePage
      title="Privacy Settings"
      intro="Member data rights: account deletion requests, and how members get a copy of their data."
      wide
    >
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-navy-100 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-semibold text-navy-900">Data export</h2>
          <p className="mt-1 text-sm text-navy-600">
            Members download a copy of their own data from Dashboard → Privacy. No admin action is needed.
          </p>
        </div>
        <div className="rounded-xl border border-navy-100 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-semibold text-navy-900">Account deletion</h2>
          <p className="mt-1 text-sm text-navy-600">
            Members request deletion from Dashboard → Privacy. Each request becomes a support ticket for an
            admin to review, because order and invoice records must be kept for accounting.
            Aim to answer within 30 days.
          </p>
        </div>
      </div>

      <h2 className="mt-8 text-sm font-semibold uppercase tracking-wide text-navy-500">Deletion requests</h2>
      <div className="mt-3 overflow-hidden rounded-xl border border-navy-100 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-navy-50 text-left text-navy-500">
              <tr>
                <th className="px-4 py-2 font-medium">Member</th>
                <th className="px-4 py-2 font-medium">Reason</th>
                <th className="px-4 py-2 font-medium">Status</th>
                <th className="px-4 py-2 font-medium">Requested</th>
                <th className="px-4 py-2 font-medium">Waiting</th>
              </tr>
            </thead>
            <tbody>
              {requests.map((r) => {
                const days = Math.floor((now - r.createdAt.getTime()) / DAY);
                const pending = r.status === "OPEN" || r.status === "IN_PROGRESS";
                return (
                  <tr key={r.id} className="border-t border-navy-100">
                    <td className="px-4 py-2">
                      <Link href={`/admin/tickets/${r.id}`} className="text-navy-900 underline">
                        {r.user.name} ({r.user.memberId})
                      </Link>
                    </td>
                    <td className="max-w-xs truncate px-4 py-2 text-navy-700">{r.message}</td>
                    <td className="px-4 py-2 text-navy-700">{r.status}</td>
                    <td className="px-4 py-2 text-navy-700">{r.createdAt.toLocaleDateString("en-IN")}</td>
                    <td className={`px-4 py-2 ${pending && days > 30 ? "font-semibold text-rose-600" : "text-navy-700"}`}>
                      {pending ? `${days} day(s)` : "—"}
                    </td>
                  </tr>
                );
              })}
              {requests.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-navy-500">
                    No account deletion requests yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </CompliancePage>
  );
}
