// Placeholder values until a real UPI ID is set via env — UPI_PAYEE_ID is
// deliberately unset by default so nobody accidentally goes live pointing
// real payments at a fake account.
const PLACEHOLDER_PAYEE_ID = "demo-placeholder@upi";
const PLACEHOLDER_PAYEE_NAME = "Digital Product Hub (Demo)";

export function getUpiPayeeId(): string {
  return process.env.UPI_PAYEE_ID?.trim() || PLACEHOLDER_PAYEE_ID;
}

export function getUpiPayeeName(): string {
  return process.env.UPI_PAYEE_NAME?.trim() || PLACEHOLDER_PAYEE_NAME;
}

export function isUpiPlaceholder(): boolean {
  return !process.env.UPI_PAYEE_ID?.trim();
}

export function buildUpiPaymentLink({ amount, note }: { amount: number | string; note: string }): string {
  const params = new URLSearchParams({
    pa: getUpiPayeeId(),
    pn: getUpiPayeeName(),
    am: String(amount),
    cu: "INR",
    tn: note,
  });
  return `upi://pay?${params.toString()}`;
}
