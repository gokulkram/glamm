"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

type RazorpaySuccessResponse = {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
};

type RazorpayOptions = {
  key: string;
  amount: number;
  currency: string;
  order_id: string;
  name: string;
  description: string;
  prefill?: { name?: string; email?: string; contact?: string };
  theme?: { color?: string };
  handler: (response: RazorpaySuccessResponse) => void;
  modal?: { ondismiss?: () => void };
};

type RazorpayInstance = {
  open: () => void;
  on: (event: "payment.failed", handler: (response: { error: { metadata: { order_id: string } } }) => void) => void;
};

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => RazorpayInstance;
  }
}

const CHECKOUT_SCRIPT_SRC = "https://checkout.razorpay.com/v1/checkout.js";

function loadCheckoutScript(): Promise<void> {
  if (window.Razorpay) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = CHECKOUT_SCRIPT_SRC;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Could not load the payment checkout script."));
    document.body.appendChild(script);
  });
}

export function PayButton({
  orderId,
  customerName,
  customerEmail,
  successHref,
}: {
  orderId: string;
  customerName: string;
  customerEmail: string;
  /** Where to go once the payment is verified; stays on the page when omitted. */
  successHref?: string;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handlePay() {
    setPending(true);
    setError(null);
    try {
      const createRes = await fetch("/api/payments/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId }),
      });
      const createData = await createRes.json();
      if (!createRes.ok) throw new Error(createData.error ?? "Could not start payment.");

      await loadCheckoutScript();
      if (!window.Razorpay) throw new Error("Payment checkout failed to load.");

      const razorpay = new window.Razorpay({
        key: createData.keyId,
        amount: createData.amountPaise,
        currency: createData.currency,
        order_id: createData.razorpayOrderId,
        name: "Digital Product Hub",
        description: "Order payment",
        prefill: { name: customerName, email: customerEmail },
        theme: { color: "#162549" },
        handler: async (response) => {
          const verifyRes = await fetch("/api/payments/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ orderId, ...response }),
          });
          const verifyData = await verifyRes.json();
          if (!verifyRes.ok) {
            setError(verifyData.error ?? "Payment verification failed.");
            setPending(false);
            return;
          }
          if (successHref) router.push(successHref);
          else router.refresh();
        },
        modal: {
          ondismiss: () => setPending(false),
        },
      });

      razorpay.on("payment.failed", (response) => {
        fetch("/api/payments/fail", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ razorpay_order_id: response.error.metadata.order_id }),
        }).catch(() => {});
        setError("Payment failed. You can try again.");
        setPending(false);
      });

      razorpay.open();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setPending(false);
    }
  }

  return (
    <div>
      <Button className="w-full" onClick={handlePay} disabled={pending}>
        {pending ? "Opening payment..." : "Pay now"}
      </Button>
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
    </div>
  );
}
