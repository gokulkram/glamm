import { createHmac, timingSafeEqual } from "crypto";

function safeEqualHex(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

/**
 * Verifies the signature Razorpay Checkout.js returns to the client after a
 * successful payment. Per Razorpay docs: HMAC-SHA256 of
 * `razorpayOrderId|razorpayPaymentId`, keyed with the account's key secret.
 * Callers MUST pass the `razorpayOrderId` that was stored on our own Order
 * record when it was created — never the value the client sends — otherwise
 * a signature valid for a cheap order could be replayed against another.
 */
export function verifyCheckoutSignature({
  razorpayOrderId,
  razorpayPaymentId,
  signature,
  keySecret,
}: {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  signature: string;
  keySecret: string;
}): boolean {
  const expected = createHmac("sha256", keySecret)
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest("hex");
  return safeEqualHex(expected, signature);
}

/**
 * Verifies a Razorpay webhook delivery. Per Razorpay docs: HMAC-SHA256 of
 * the exact raw request body, keyed with the webhook secret (a different
 * secret from the API key secret). `rawBody` must be the untouched request
 * text, never a re-serialized/parsed-then-stringified version.
 */
export function verifyWebhookSignature({
  rawBody,
  signature,
  webhookSecret,
}: {
  rawBody: string;
  signature: string;
  webhookSecret: string;
}): boolean {
  const expected = createHmac("sha256", webhookSecret).update(rawBody).digest("hex");
  return safeEqualHex(expected, signature);
}
