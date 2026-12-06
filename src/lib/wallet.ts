import { prisma } from "@/lib/prisma";
import { getMemberPayments } from "@/lib/member-payments";

/**
 * A read-only summary of real money already recorded for a member — the
 * difference between Member Payments received and Withdrawals paid out.
 * There is no stored wallet balance anywhere; this is computed fresh from
 * the existing Payment/Withdrawal records each time.
 */
export async function getWalletSummary(userId: string) {
  const [{ totalReceived }, paid, pending, approved] = await Promise.all([
    getMemberPayments(userId),
    prisma.withdrawalRequest.aggregate({ where: { userId, status: "PAID" }, _sum: { amountInr: true } }),
    prisma.withdrawalRequest.aggregate({ where: { userId, status: "PENDING" }, _sum: { amountInr: true } }),
    prisma.withdrawalRequest.aggregate({ where: { userId, status: "APPROVED" }, _sum: { amountInr: true } }),
  ]);

  const totalWithdrawn = Number(paid._sum.amountInr ?? 0);

  return {
    totalReceived,
    totalWithdrawn,
    netBalance: totalReceived - totalWithdrawn,
    pendingWithdrawalAmount: Number(pending._sum.amountInr ?? 0),
    approvedWithdrawalAmount: Number(approved._sum.amountInr ?? 0),
  };
}
