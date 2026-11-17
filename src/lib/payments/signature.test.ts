import { describe, it, expect } from "vitest";
import { createHmac } from "crypto";
import { verifyCheckoutSignature, verifyWebhookSignature } from "@/lib/payments/signature";

describe("verifyCheckoutSignature", () => {
  const keySecret = "test_key_secret_abc123";
  const razorpayOrderId = "order_TestOrderId123";
  const razorpayPaymentId = "pay_TestPaymentId456";

  function sign(orderId: string, paymentId: string, secret: string) {
    return createHmac("sha256", secret).update(`${orderId}|${paymentId}`).digest("hex");
  }

  it("accepts a correctly computed signature", () => {
    const signature = sign(razorpayOrderId, razorpayPaymentId, keySecret);
    expect(
      verifyCheckoutSignature({ razorpayOrderId, razorpayPaymentId, signature, keySecret }),
    ).toBe(true);
  });

  it("rejects a tampered payment id (order-swap style attack)", () => {
    const signature = sign(razorpayOrderId, razorpayPaymentId, keySecret);
    expect(
      verifyCheckoutSignature({
        razorpayOrderId,
        razorpayPaymentId: "pay_DifferentPaymentId",
        signature,
        keySecret,
      }),
    ).toBe(false);
  });

  it("rejects a signature produced with the wrong secret", () => {
    const signature = sign(razorpayOrderId, razorpayPaymentId, "wrong_secret");
    expect(
      verifyCheckoutSignature({ razorpayOrderId, razorpayPaymentId, signature, keySecret }),
    ).toBe(false);
  });

  it("rejects garbage input without throwing", () => {
    expect(
      verifyCheckoutSignature({
        razorpayOrderId,
        razorpayPaymentId,
        signature: "not-even-hex-and-wrong-length",
        keySecret,
      }),
    ).toBe(false);
  });
});

describe("verifyWebhookSignature", () => {
  const webhookSecret = "test_webhook_secret_xyz789";
  const rawBody = JSON.stringify({ event: "payment.captured", payload: { foo: "bar" } });

  it("accepts a correctly computed signature over the exact raw body", () => {
    const signature = createHmac("sha256", webhookSecret).update(rawBody).digest("hex");
    expect(verifyWebhookSignature({ rawBody, signature, webhookSecret })).toBe(true);
  });

  it("rejects if the body is re-serialized differently (whitespace changed)", () => {
    const signature = createHmac("sha256", webhookSecret).update(rawBody).digest("hex");
    const reserialized = JSON.stringify(JSON.parse(rawBody), null, 2);
    expect(verifyWebhookSignature({ rawBody: reserialized, signature, webhookSecret })).toBe(false);
  });

  it("rejects a signature signed with the wrong secret", () => {
    const signature = createHmac("sha256", "wrong_secret").update(rawBody).digest("hex");
    expect(verifyWebhookSignature({ rawBody, signature, webhookSecret })).toBe(false);
  });
});
