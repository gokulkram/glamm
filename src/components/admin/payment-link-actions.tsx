"use client";

import { useEffect, useState } from "react";
import { Loader2, Share2 } from "lucide-react";
import { getPaymentShareDetails, type PaymentShareDetails } from "@/app/actions/waiting-payment";

function WhatsAppIcon() {
  return (
    <svg width={14} height={14} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12.04 2c-5.52 0-10 4.48-10 10 0 1.76.46 3.48 1.34 5L2 22l5.17-1.35A9.96 9.96 0 0 0 12.04 22c5.52 0 10-4.48 10-10s-4.48-10-10-10Zm4.5 12.05c-.25-.12-1.46-.72-1.68-.8-.23-.08-.39-.12-.56.12-.17.25-.64.8-.78.96-.14.17-.29.19-.53.06-.25-.12-1.05-.39-2-1.23-.74-.66-1.24-1.47-1.38-1.72-.14-.25-.02-.38.11-.5.11-.11.25-.29.37-.43.12-.14.17-.25.25-.41.08-.17.04-.31-.02-.43-.06-.12-.56-1.35-.77-1.85-.2-.48-.41-.42-.56-.42-.14 0-.31-.02-.47-.02-.17 0-.43.06-.66.31-.23.25-.86.84-.86 2.06s.88 2.4 1 2.56c.12.17 1.73 2.64 4.2 3.7.59.25 1.05.4 1.41.52.59.19 1.13.16 1.55.1.47-.07 1.46-.6 1.67-1.17.2-.58.2-1.08.14-1.17-.06-.1-.23-.16-.48-.28Z" />
    </svg>
  );
}

type Busy = "whatsapp" | "share" | null;

/**
 * Admin "Action" cell for an unpaid registration: sends the member their login
 * details, amount, payment link and the business plan images.
 * - WhatsApp: opens a chat with the member (text only — WhatsApp links can't carry files, so images go as links).
 * - Share: the device's share sheet with the plan images attached as real pictures (pick WhatsApp there).
 */
export function PaymentLinkActions({ orderId }: { orderId: string }) {
  const [busy, setBusy] = useState<Busy>(null);
  const [error, setError] = useState<string | null>(null);
  const [canShareFiles, setCanShareFiles] = useState(false);
  const [cached, setCached] = useState<PaymentShareDetails | null>(null);

  useEffect(() => {
    try {
      const probe = new File([""], "probe.png", { type: "image/png" });
      setCanShareFiles(typeof navigator.share === "function" && !!navigator.canShare?.({ files: [probe] }));
    } catch {
      setCanShareFiles(false);
    }
  }, []);

  async function load(): Promise<PaymentShareDetails | null> {
    if (cached) return cached;
    const res = await getPaymentShareDetails(orderId);
    if (!res.ok) {
      setError(res.error);
      return null;
    }
    setCached(res.details);
    return res.details;
  }

  async function whatsapp() {
    setError(null);
    setBusy("whatsapp");
    // Open the tab now (inside the click) so the browser doesn't block it as a pop-up.
    const tab = window.open("about:blank", "_blank");
    const d = await load();
    setBusy(null);
    if (!d) return tab?.close();
    const digits = d.mobile.replace(/\D/g, "");
    const url = `https://wa.me/${digits.length === 10 ? `91${digits}` : digits}?text=${encodeURIComponent(d.message)}`;
    if (tab) tab.location.href = url;
    else window.location.href = url;
  }

  async function share() {
    setError(null);
    setBusy("share");
    try {
      const d = await load();
      if (!d) return;
      const files: File[] = [];
      for (const [i, url] of d.imageUrls.entries()) {
        const res = await fetch(url).catch(() => null);
        if (!res?.ok) continue;
        const blob = await res.blob();
        const ext = blob.type.split("/")[1]?.replace("jpeg", "jpg") ?? "png";
        files.push(new File([blob], `business-plan-${i + 1}.${ext}`, { type: blob.type }));
      }
      const data = { title: "Digital Product Hub", text: d.message, files };
      await navigator.share(files.length && navigator.canShare?.(data) ? data : { title: data.title, text: d.message });
    } catch (e) {
      if ((e as Error)?.name !== "AbortError") setError("Sharing isn't available here — use WhatsApp instead.");
    } finally {
      setBusy(null);
    }
  }

  const btn =
    "inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-medium shadow-sm transition-colors disabled:opacity-60";
  const spin = <Loader2 size={13} className="animate-spin" />;
  return (
    <div>
      <div className="flex items-center gap-1.5 whitespace-nowrap">
        <button
          type="button"
          onClick={whatsapp}
          disabled={!!busy}
          className={`${btn} border-green-300 bg-white text-green-700 hover:bg-green-50`}
          title="Send login details, payment link and plan images to this member on WhatsApp"
        >
          {busy === "whatsapp" ? spin : <WhatsAppIcon />} WhatsApp
        </button>
        {canShareFiles && (
          <button
            type="button"
            onClick={share}
            disabled={!!busy}
            className={`${btn} border-navy-900 bg-navy-900 text-white hover:bg-navy-800`}
            title="Share with the business plan images attached"
          >
            {busy === "share" ? spin : <Share2 size={13} />} Share
          </button>
        )}
      </div>
      {error && <p className="mt-1 text-[11px] text-red-600">{error}</p>}
    </div>
  );
}
