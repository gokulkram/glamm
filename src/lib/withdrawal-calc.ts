/** Pure withdrawal maths, shared by the member form (live preview) and the server (the real check). */

export type WithdrawalChargeSettings = {
  /** % of the withdrawal amount taken as a charge. */
  chargePercent: number;
  /** Fixed ₹ charge added per withdrawal. */
  chargeFlatInr: number;
  /** TDS % on the withdrawal amount; 0 when not applicable. */
  tdsPercent: number;
};

const round2 = (n: number) => Math.round(n * 100) / 100;

export function calculateWithdrawal(amountInr: number, s: WithdrawalChargeSettings) {
  const amount = Number.isFinite(amountInr) && amountInr > 0 ? round2(amountInr) : 0;
  const charges = amount > 0 ? round2((amount * s.chargePercent) / 100 + s.chargeFlatInr) : 0;
  const tds = amount > 0 ? round2((amount * s.tdsPercent) / 100) : 0;
  const net = round2(amount - charges - tds);
  return { amount, charges, tds, net };
}

export const WITHDRAWAL_STATUS_LABEL: Record<string, string> = {
  PENDING: "Pending",
  UNDER_REVIEW: "Under Review",
  APPROVED: "Approved",
  PROCESSING: "Processing",
  PAID: "Paid",
  REJECTED: "Rejected",
  CANCELLED: "Cancelled",
};

export const WITHDRAWAL_STATUS_STYLE: Record<string, string> = {
  PENDING: "bg-amber-100 text-amber-700",
  UNDER_REVIEW: "bg-sky-100 text-sky-700",
  APPROVED: "bg-blue-100 text-blue-700",
  PROCESSING: "bg-indigo-100 text-indigo-700",
  PAID: "bg-green-100 text-green-700",
  REJECTED: "bg-rose-100 text-rose-700",
  CANCELLED: "bg-navy-100 text-navy-600",
};

/** Statuses a member can still cancel from. */
export const MEMBER_CANCELLABLE = ["PENDING", "UNDER_REVIEW"];
