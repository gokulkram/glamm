import Razorpay from "razorpay";

export function isRazorpayConfigured() {
  return Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
}

export function getRazorpayClient() {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) {
    throw new Error(
      "Razorpay is not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET (Test Mode keys from the Razorpay dashboard) in .env.",
    );
  }
  return new Razorpay({ key_id: keyId, key_secret: keySecret });
}

/** Rupees (e.g. 200.00) -> paise (integer), Razorpay's smallest currency unit. */
export function toPaise(amountInr: number | string) {
  return Math.round(Number(amountInr) * 100);
}
