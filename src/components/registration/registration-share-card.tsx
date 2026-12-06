"use client";

import { useEffect, useState } from "react";
import { Copy, Check, MessageSquare, Mail, Share2, FileText, Link2 } from "lucide-react";

function WhatsAppIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12.04 2c-5.52 0-10 4.48-10 10 0 1.76.46 3.48 1.34 5L2 22l5.17-1.35A9.96 9.96 0 0 0 12.04 22c5.52 0 10-4.48 10-10s-4.48-10-10-10Zm4.5 12.05c-.25-.12-1.46-.72-1.68-.8-.23-.08-.39-.12-.56.12-.17.25-.64.8-.78.96-.14.17-.29.19-.53.06-.25-.12-1.05-.39-2-1.23-.74-.66-1.24-1.47-1.38-1.72-.14-.25-.02-.38.11-.5.11-.11.25-.29.37-.43.12-.14.17-.25.25-.41.08-.17.04-.31-.02-.43-.06-.12-.56-1.35-.77-1.85-.2-.48-.41-.42-.56-.42-.14 0-.31-.02-.47-.02-.17 0-.43.06-.66.31-.23.25-.86.84-.86 2.06s.88 2.4 1 2.56c.12.17 1.73 2.64 4.2 3.7.59.25 1.05.4 1.41.52.59.19 1.13.16 1.55.1.47-.07 1.46-.6 1.67-1.17.2-.58.2-1.08.14-1.17-.06-.1-.23-.16-.48-.28Z" />
    </svg>
  );
}

export type ShareDetails = {
  name: string;
  memberId: string;
  mobile: string;
  /** What's shown in the card: the approved photo, or the generic placeholder. */
  photoUrl: string;
  /** Absolute URL of an approved photo, or null while it's still waiting for approval. */
  sharePhotoUrl: string | null;
  referralLink: string;
  businessPlanUrl: string;
  orderStatus: string;
};

const btnBase = "inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium shadow-sm transition-colors";
const btn = `${btnBase} border-navy-200 bg-white text-navy-800 hover:bg-navy-50`;
const btnPrimary = `${btnBase} border-navy-900 bg-navy-900 text-white hover:bg-navy-800`;

/** "Share details" card shown on a registration order: member details + ready-to-send text. */
export function RegistrationShareCard({
  details,
  justRegistered,
  className = "mt-6",
}: {
  details: ShareDetails;
  justRegistered: boolean;
  /** Outer spacing; defaults to a top margin. */
  className?: string;
}) {
  const paid = details.orderStatus === "PAID";
  const [copied, setCopied] = useState<"text" | "link" | null>(null);
  const [shareError, setShareError] = useState<string | null>(null);
  // Checked after mount so server and client render the same HTML first.
  const [canNativeShare, setCanNativeShare] = useState(false);
  useEffect(() => setCanNativeShare(typeof navigator.share === "function"), []);

  const message = [
    "Welcome to Digital Product Hub!",
    "",
    `Name: ${details.name}`,
    `A/c No (Member ID): ${details.memberId}`,
    `Mobile: ${details.mobile}`,
    ...(details.sharePhotoUrl ? [`Photo: ${details.sharePhotoUrl}`] : []),
    `Referral link: ${details.referralLink}`,
    `Business plan (PDF): ${details.businessPlanUrl}`,
  ].join("\n");

  async function copy(text: string, which: "text" | "link") {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(which);
      setTimeout(() => setCopied(null), 2000);
    } catch {
      // Clipboard can be unavailable; the text is still visible to copy by hand.
    }
  }

  /** Phone share sheet, attaching the business plan PDF (and the approved photo) as real files where supported. */
  async function nativeShare() {
    setShareError(null);
    try {
      const files: File[] = [];
      const fetchFile = async (url: string, name: string) => {
        const res = await fetch(url);
        if (!res.ok) return;
        const blob = await res.blob();
        files.push(new File([blob], name, { type: blob.type }));
      };
      await fetchFile(details.businessPlanUrl, "business-plan.pdf");
      if (details.sharePhotoUrl) {
        const ext = details.sharePhotoUrl.split(".").pop()?.split("?")[0] ?? "jpg";
        await fetchFile(details.sharePhotoUrl, `${details.memberId}-photo.${ext}`);
      }
      const withFiles = { title: "Digital Product Hub", text: message, files };
      if (files.length && navigator.canShare?.(withFiles)) {
        await navigator.share(withFiles);
      } else {
        await navigator.share({ title: "Digital Product Hub", text: message });
      }
    } catch (error) {
      if ((error as Error)?.name !== "AbortError") setShareError("Sharing isn't available here — use WhatsApp, SMS or Copy text.");
    }
  }


  return (
    <div className={`${className} flex flex-col overflow-hidden rounded-xl border bg-white shadow-sm ${paid ? "border-green-200" : "border-amber-200"}`}>
      <div className={`px-5 py-3 ${paid ? "bg-green-50" : "bg-amber-50"}`}>
        <h2 className={`text-sm font-semibold ${paid ? "text-green-800" : "text-amber-900"}`}>
          {!paid
            ? "Registration received — waiting for payment"
            : justRegistered
              ? "Registration successful. Share the details"
              : "Share registration details"}
        </h2>
        {!paid && (
          <p className="mt-0.5 text-xs text-amber-800">
            The registration is complete only after the payment is done. Until then the account stays pending.
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-start gap-5 p-5">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={details.photoUrl} alt="" className="h-20 w-20 shrink-0 rounded-full border border-navy-100 object-cover" />
        <dl className="grid min-w-0 flex-1 grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
          <dt className="text-navy-500">A/c No</dt>
          <dd className="font-mono font-semibold text-navy-900">{details.memberId}</dd>
          <dt className="text-navy-500">Name</dt>
          <dd className="font-medium text-navy-900">{details.name}</dd>
          <dt className="text-navy-500">Contact</dt>
          <dd className="text-navy-900">{details.mobile}</dd>
          <dt className="text-navy-500">Photo</dt>
          <dd className="text-navy-700">{details.sharePhotoUrl ? "Approved" : "Waiting for admin approval (not included in the message yet)"}</dd>
          <dt className="text-navy-500">Referral link</dt>
          <dd className="flex min-w-0 items-center gap-1.5">
            <span className="truncate font-mono text-xs text-navy-700">{details.referralLink}</span>
            <button type="button" onClick={() => copy(details.referralLink, "link")} className="shrink-0 text-indigo-600 hover:text-indigo-800" aria-label="Copy referral link">
              {copied === "link" ? <Check size={14} /> : <Link2 size={14} />}
            </button>
          </dd>
          <dt className="text-navy-500">Business plan</dt>
          <dd>
            <a href={details.businessPlanUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-indigo-600 hover:underline">
              <FileText size={14} /> business-plan.pdf
            </a>
          </dd>
        </dl>
      </div>

      {/* Grows when the card is stretched next to a taller column. */}
      <div className="flex flex-1 flex-col border-t border-navy-100 px-5 py-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-navy-500">Text message</p>
        <pre className="mt-2 flex-1 whitespace-pre-wrap break-words rounded-lg bg-navy-50 p-3 font-sans text-xs text-navy-800">{message}</pre>

        <div className="mt-3 flex flex-wrap gap-2">
          <a href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noreferrer" className={`${btnBase} border-green-300 bg-white text-green-700 hover:bg-green-50`}>
            <WhatsAppIcon /> WhatsApp
          </a>
          <a href={`sms:${details.mobile}?&body=${encodeURIComponent(message)}`} className={btn}>
            <MessageSquare size={15} /> SMS
          </a>
          <a href={`mailto:?subject=${encodeURIComponent("Your Digital Product Hub account")}&body=${encodeURIComponent(message)}`} className={btn}>
            <Mail size={15} /> Email
          </a>
          <button type="button" onClick={() => copy(message, "text")} className={btn}>
            {copied === "text" ? <Check size={15} /> : <Copy size={15} />} {copied === "text" ? "Copied!" : "Copy text"}
          </button>
          {canNativeShare && (
            <button type="button" onClick={nativeShare} className={btnPrimary}>
              <Share2 size={15} /> Share with PDF
            </button>
          )}
        </div>
        {shareError && <p className="mt-2 text-xs text-red-600">{shareError}</p>}
        <p className="mt-2 text-[11px] text-navy-400">
          WhatsApp, SMS and email send the PDF as a link. &quot;Share with PDF&quot; (on phones) attaches the PDF file itself.
        </p>
      </div>
    </div>
  );
}
