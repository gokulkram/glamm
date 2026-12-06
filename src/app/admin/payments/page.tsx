import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getAllMemberPayments } from "@/lib/member-payments";
import { RecordPaymentForm } from "@/components/admin/record-payment-form";

export default async function AdminPaymentsPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/payments");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const payments = await getAllMemberPayments();

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
      <h1 className="text-2xl font-semibold text-navy-900">Member payments</h1>
      <p className="mt-1 text-sm text-navy-600">
        A record of real payments made to members (e.g. bank transfers). This is not an automated
        points-to-cash calculation — each entry is manually recorded here.
      </p>

      <div className="mt-6 rounded-xl border border-navy-100 bg-white p-5 shadow-sm">
        <h2 className="text-sm font-semibold text-navy-900">Record a payment</h2>
        <div className="mt-3">
          <RecordPaymentForm />
        </div>
      </div>

      <div className="mt-8 overflow-hidden rounded-xl border border-navy-100">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
          <thead className="bg-navy-50 text-left text-navy-500">
            <tr>
              <th className="px-4 py-2 font-medium">Member</th>
              <th className="px-4 py-2 font-medium">Amount</th>
              <th className="px-4 py-2 font-medium">Transaction ID</th>
              <th className="px-4 py-2 font-medium">Date</th>
              <th className="px-4 py-2 font-medium">Note</th>
              <th className="px-4 py-2 font-medium">Recorded by</th>
            </tr>
          </thead>
          <tbody>
            {payments.map((p) => (
              <tr key={p.id} className="border-t border-navy-100">
                <td className="px-4 py-2 text-navy-900">
                  {p.user.memberId} <span className="text-navy-400">· {p.user.name}</span>
                </td>
                <td className="px-4 py-2 font-medium text-navy-900">₹{Number(p.amount).toLocaleString("en-IN")}</td>
                <td className="px-4 py-2 font-mono text-xs text-navy-700">{p.transactionId}</td>
                <td className="px-4 py-2 text-navy-700">{p.transactionDate.toLocaleDateString("en-IN")}</td>
                <td className="px-4 py-2 text-navy-500">{p.note ?? "—"}</td>
                <td className="px-4 py-2 text-navy-500">{p.recordedBy.memberId}</td>
              </tr>
            ))}
            {payments.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-6 text-center text-navy-500">
                  No payments recorded yet.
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
