import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { ArrowLeft } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AwardBonusPointsButton } from "@/components/admin/award-bonus-points-button";

const GATEWAY_LABELS: Record<string, { label: string; verified: boolean }> = {
  razorpay: { label: "Razorpay (signature-verified)", verified: true },
  upi_self_report: { label: "UPI self-reported (not gateway-verified)", verified: false },
};

const UPI_BONUS_SOURCE_TYPE = "UPI_SELF_REPORT_BONUS";

export default async function PaymentVerificationPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/payment-management/verification");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const payments = await prisma.payment.findMany({
    where: { status: "PAID" },
    include: { order: { include: { user: { select: { memberId: true, name: true } } } } },
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  const awardedPaymentIds = new Set(
    (
      await prisma.bonusPointLedger.findMany({
        where: { sourceType: UPI_BONUS_SOURCE_TYPE, sourceId: { in: payments.map((p) => p.id) } },
        select: { sourceId: true },
      })
    ).map((e) => e.sourceId),
  );

  return (
    <div className="w-full px-4 py-12 sm:px-6 lg:px-10">
      <Link href="/admin/payment-management" className="flex items-center gap-1.5 text-sm font-medium text-navy-600 hover:text-navy-900">
        <ArrowLeft size={14} />
        Payment Management
      </Link>

      <h1 className="mt-3 text-2xl font-semibold text-navy-900">Payment Verification</h1>
      <p className="mt-1 text-sm text-navy-600">
        Razorpay payments are verified automatically by gateway signature. UPI QR payments are
        self-reported by the payer with no gateway confirmation — this list shows which is which so
        self-reported ones can be spot-checked.
      </p>

      <div className="mt-6 overflow-hidden rounded-xl border border-navy-100">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
          <thead className="bg-navy-50 text-left text-navy-500">
            <tr>
              <th className="px-4 py-2 font-medium">Order</th>
              <th className="px-4 py-2 font-medium">Member</th>
              <th className="px-4 py-2 font-medium">Amount</th>
              <th className="px-4 py-2 font-medium">Verification</th>
              <th className="px-4 py-2 font-medium">Bonus mobile</th>
              <th className="px-4 py-2 font-medium">Date</th>
              <th className="px-4 py-2 font-medium" />
            </tr>
          </thead>
          <tbody>
            {payments.map((p) => {
              const info = GATEWAY_LABELS[p.gateway] ?? { label: p.gateway, verified: false };
              const isSelfReported = p.gateway === "upi_self_report";
              const alreadyAwarded = awardedPaymentIds.has(p.id);
              return (
                <tr key={p.id} className="border-t border-navy-100">
                  <td className="px-4 py-2">
                    <Link href={`/orders/${p.orderId}`} className="text-navy-900 underline">
                      {p.order.orderNumber}
                    </Link>
                  </td>
                  <td className="px-4 py-2 text-navy-700">
                    {p.order.user.memberId} <span className="text-navy-400">· {p.order.user.name}</span>
                  </td>
                  <td className="px-4 py-2 text-navy-700">₹{p.amount.toString()}</td>
                  <td className="px-4 py-2">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                        info.verified ? "bg-green-100 text-green-700" : "bg-amber-100 text-amber-700"
                      }`}
                    >
                      {info.label}
                    </span>
                  </td>
                  <td className="px-4 py-2 font-mono text-xs text-navy-700">
                    {p.selfReportedMobile ?? p.order.bonusMobile ?? "—"}
                    {p.order.bonusMobile && p.selfReportedMobile && p.selfReportedMobile !== p.order.bonusMobile && (
                      <span className="block text-[10px] text-navy-400">order form: {p.order.bonusMobile}</span>
                    )}
                    {p.order.purpose === "REGISTRATION_RE" && p.order.bonusMobile && (
                      <span className="block font-sans text-[10px] text-indigo-600">Re-registration</span>
                    )}
                  </td>
                  <td className="px-4 py-2 text-navy-700">{p.createdAt.toLocaleString("en-IN")}</td>
                  <td className="px-4 py-2 text-right">
                    {isSelfReported &&
                      (alreadyAwarded ? (
                        <span className="text-xs font-medium text-green-700">3 pts awarded</span>
                      ) : (
                        <AwardBonusPointsButton paymentId={p.id} />
                      ))}
                  </td>
                </tr>
              );
            })}
            {payments.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-6 text-center text-navy-500">
                  No paid payments yet.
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
