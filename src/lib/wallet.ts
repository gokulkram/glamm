import { prisma } from "@/lib/prisma";
import { getSettingStrings } from "@/lib/settings";
import { GOLDEN_POINT_VALUE_INR, PAYOUT_KIND } from "@/lib/benefit-achiever";

// ---------------------------------------------------------------------------
// My Wallet: one ledger built from the records that already exist — there is
// no stored balance anywhere; everything is computed fresh each time.
//   Credits  = Member Payments recorded by admin + Benefit payouts (Star gift,
//              Golden Points payment, 50-day prize)
//   Debits   = Withdrawals marked PAID
//   Blocked  = Withdrawal requests still in progress (pending, under review,
//              approved, processing) — reserved so they can't be requested twice
//   Pending  = Golden Points earned but not yet paid out (value × ₹100)
// ---------------------------------------------------------------------------

/** Withdrawal statuses that still hold (block) money in the wallet. */
export const IN_PROGRESS_WITHDRAWAL = ["PENDING", "UNDER_REVIEW", "APPROVED", "PROCESSING"] as const;

export type WalletEntry = {
  id: string;
  ref: string;
  date: Date;
  direction: "CREDIT" | "DEBIT";
  type: string;
  amount: number;
  status: string;
  note: string | null;
};

const BENEFIT_LABEL: Record<string, string> = {
  [PAYOUT_KIND.TIER_GIFT]: "Star gift",
  [PAYOUT_KIND.GOLDEN]: "Golden Points payment",
  [PAYOUT_KIND.JOURNEY]: "50-day journey prize",
};

const shortId = (prefix: string, id: string) => `${prefix}-${id.slice(-8).toUpperCase()}`;

/** Every credit (income received) for the member, newest first. */
export async function getWalletCredits(userId: string): Promise<WalletEntry[]> {
  const [payments, benefits] = await Promise.all([
    prisma.memberPayment.findMany({ where: { userId } }),
    prisma.benefitPayout.findMany({ where: { userId } }),
  ]);
  return [
    ...payments.map((p) => ({
      id: p.id,
      ref: p.transactionId,
      date: p.transactionDate,
      direction: "CREDIT" as const,
      type: "Income payment",
      amount: Number(p.amount),
      status: "CREDITED",
      note: p.note,
    })),
    ...benefits.map((b) => ({
      id: b.id,
      ref: b.transactionRef || shortId("BEN", b.id),
      date: b.paidAt,
      direction: "CREDIT" as const,
      type: BENEFIT_LABEL[b.kind] ?? b.kind,
      amount: Number(b.amountInr),
      status: "CREDITED",
      note: b.description,
    })),
  ].sort((a, b) => b.date.getTime() - a.date.getTime());
}

export async function getWithdrawals(userId: string) {
  return prisma.withdrawalRequest.findMany({ where: { userId }, orderBy: { createdAt: "desc" } });
}

/** Withdrawals as ledger entries (all statuses). Only PAID ones are real debits. */
export async function getWithdrawalEntries(userId: string): Promise<WalletEntry[]> {
  return (await getWithdrawals(userId)).map((w) => ({
    id: w.id,
    ref: w.paymentReference || shortId("WD", w.id),
    date: w.paidAt ?? w.createdAt,
    direction: "DEBIT" as const,
    type: "Withdrawal",
    amount: Number(w.amountInr),
    status: w.status,
    note: w.decisionNote ?? w.note,
  }));
}

export async function getWalletDebits(userId: string): Promise<WalletEntry[]> {
  return (await getWithdrawalEntries(userId)).filter((w) => w.status === "PAID");
}

/** Credits and all withdrawal requests together, newest first. */
export async function getWalletTransactions(userId: string): Promise<WalletEntry[]> {
  const [credits, withdrawals] = await Promise.all([getWalletCredits(userId), getWithdrawalEntries(userId)]);
  return [...credits, ...withdrawals].sort((a, b) => b.date.getTime() - a.date.getTime());
}

const sum = (rows: { amount: number }[]) => rows.reduce((t, r) => t + r.amount, 0);

export async function getWalletBalances(userId: string) {
  const [credits, withdrawals, golden, goldenPaid] = await Promise.all([
    getWalletCredits(userId),
    getWithdrawalEntries(userId),
    prisma.goldenPointLedger.aggregate({ where: { userId, status: "APPROVED" }, _sum: { points: true } }),
    prisma.benefitPayout.aggregate({ where: { userId, kind: PAYOUT_KIND.GOLDEN }, _sum: { amountInr: true } }),
  ]);

  const totalCredited = sum(credits);
  const totalWithdrawn = sum(withdrawals.filter((w) => w.status === "PAID"));
  // "Pending" = waiting for a decision; "approved" = approved and being paid out.
  const pendingWithdrawals = sum(withdrawals.filter((w) => w.status === "PENDING" || w.status === "UNDER_REVIEW"));
  const approvedWithdrawals = sum(withdrawals.filter((w) => w.status === "APPROVED" || w.status === "PROCESSING"));
  const blocked = pendingWithdrawals + approvedWithdrawals;
  const totalBalance = totalCredited - totalWithdrawn;
  const goldenPoints = golden._sum.points ?? 0;
  const pendingEarnings = Math.max(0, goldenPoints * GOLDEN_POINT_VALUE_INR - Number(goldenPaid._sum.amountInr ?? 0));

  const byType = new Map<string, number>();
  for (const c of credits) byType.set(c.type, (byType.get(c.type) ?? 0) + c.amount);

  return {
    totalBalance,
    available: Math.max(0, totalBalance - blocked),
    pending: pendingEarnings,
    blocked,
    totalCredited,
    totalWithdrawn,
    pendingWithdrawals,
    approvedWithdrawals,
    goldenPoints,
    creditsByType: [...byType.entries()].map(([type, amount]) => ({ type, amount })),
  };
}

/** Online (gateway) payments the member made for their orders. */
export async function getGatewayPayments(userId: string) {
  return prisma.payment.findMany({
    where: { order: { userId } },
    include: { order: { select: { orderNumber: true, purpose: true } } },
    orderBy: { createdAt: "desc" },
  });
}

export async function getMemberInvoices(userId: string) {
  return prisma.invoice.findMany({
    where: { order: { userId } },
    include: { order: { select: { orderNumber: true, purpose: true, amount: true } } },
    orderBy: { issuedAt: "desc" },
  });
}

/** TDS rate (%) the admin set under Compliance → GST & Invoice; null when not configured. */
export async function getTdsRatePercent(): Promise<number | null> {
  const s = await getSettingStrings(["tds_rate_percent"]);
  const rate = Number(s.tds_rate_percent);
  return s.tds_rate_percent && Number.isFinite(rate) && rate > 0 ? rate : null;
}

export const inr = (n: number) => `₹${n.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
