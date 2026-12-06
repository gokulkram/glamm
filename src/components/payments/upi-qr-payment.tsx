"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import QRCode from "qrcode";
import { Button } from "@/components/ui/button";

// Simple inline WhatsApp glyph — lucide-react doesn't ship a WhatsApp icon.
function WhatsAppIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12.04 2c-5.52 0-10 4.48-10 10 0 1.76.46 3.48 1.34 5L2 22l5.17-1.35A9.96 9.96 0 0 0 12.04 22c5.52 0 10-4.48 10-10s-4.48-10-10-10Zm0 18.2c-1.6 0-3.17-.43-4.54-1.24l-.33-.2-3.07.8.82-3-.21-.34a8.17 8.17 0 0 1-1.26-4.37c0-4.53 3.68-8.21 8.21-8.21 4.53 0 8.21 3.68 8.21 8.21 0 4.53-3.68 8.35-8.21 8.35Zm4.5-6.15c-.25-.12-1.46-.72-1.68-.8-.23-.08-.39-.12-.56.12-.17.25-.64.8-.78.96-.14.17-.29.19-.53.06-.25-.12-1.05-.39-2-1.23-.74-.66-1.24-1.47-1.38-1.72-.14-.25-.02-.38.11-.5.11-.11.25-.29.37-.43.12-.14.17-.25.25-.41.08-.17.04-.31-.02-.43-.06-.12-.56-1.35-.77-1.85-.2-.48-.41-.42-.56-.42-.14 0-.31-.02-.47-.02-.17 0-.43.06-.66.31-.23.25-.86.84-.86 2.06s.88 2.4 1 2.56c.12.17 1.73 2.64 4.2 3.7.59.25 1.05.4 1.41.52.59.19 1.13.16 1.55.1.47-.07 1.46-.6 1.67-1.17.2-.58.2-1.08.14-1.17-.06-.1-.23-.16-.48-.28Z" />
    </svg>
  );
}

export function UpiQrPayment({
  orderId,
  orderNumber,
  amountInr,
  upiLink,
  isPlaceholder,
  shareUrl,
  defaultMobile,
  successHref,
}: {
  orderId: string;
  orderNumber: string;
  amountInr: string;
  upiLink: string;
  isPlaceholder: boolean;
  shareUrl: string;
  defaultMobile: string;
  /** Where to go once the payment is confirmed; stays on the page when omitted. */
  successHref?: string;
}) {
  const router = useRouter();
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [mobile, setMobile] = useState(defaultMobile);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    QRCode.toDataURL(upiLink, { width: 220, margin: 1 })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setError("Could not generate the QR code.");
      });
    return () => {
      cancelled = true;
    };
  }, [upiLink]);

  async function handleConfirmPaid() {
    if (!/^\d{10,15}$/.test(mobile.trim())) {
      setError("Enter a valid mobile number (10–15 digits) before confirming.");
      return;
    }
    setPending(true);
    setError(null);
    const { confirmUpiSelfReportedPayment } = await import("@/app/actions/payments");
    const result = await confirmUpiSelfReportedPayment(orderId, mobile.trim());
    if (result.ok) {
      if (successHref) router.push(successHref);
      else router.refresh();
    } else {
      setError(result.error);
      setPending(false);
    }
  }

  const whatsappMessage = `Pay ₹${amountInr} for order ${orderNumber} on Digital Product Hub: ${shareUrl}`;
  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(whatsappMessage)}`;

  return (
    <div className="space-y-3">
      {isPlaceholder && (
        <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
          Demo UPI ID — set <code>UPI_PAYEE_ID</code> in the server environment before accepting
          real payments.
        </p>
      )}
      <div>
        <label htmlFor="upi-mobile" className="block text-sm font-medium text-navy-800">
          Your mobile number
        </label>
        <input
          id="upi-mobile"
          value={mobile}
          onChange={(e) => setMobile(e.target.value)}
          placeholder="9876543210"
          className="mt-1 w-full max-w-xs rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />
        <p className="mt-1 text-xs text-navy-500">
          Used only for an admin to manually review this payment — nothing is granted automatically.
        </p>
      </div>
      <p className="text-sm text-navy-700">Scan the QR code with any UPI app to pay ₹{amountInr}.</p>
      <div className="flex justify-center rounded-xl border border-navy-100 bg-white p-4">
        {qrDataUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={qrDataUrl} alt="UPI payment QR code" width={220} height={220} />
        ) : (
          <div className="flex h-[220px] w-[220px] items-center justify-center text-xs text-navy-400">
            Generating QR code...
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        <Button type="button" className="flex-1" onClick={handleConfirmPaid} disabled={pending}>
          {pending ? "Confirming..." : "I've paid"}
        </Button>
        <a
          href={whatsappHref}
          target="_blank"
          rel="noreferrer"
          className="flex items-center justify-center gap-1.5 rounded-lg border border-navy-200 px-4 py-2 text-sm font-medium text-navy-700 hover:bg-navy-50"
        >
          <WhatsAppIcon size={15} />
          Share on WhatsApp
        </a>
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
