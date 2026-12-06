"use client";

import { useEffect, useState } from "react";
import { Mail, Facebook, Send, Instagram, Link2, Check, Paperclip } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getActiveReferralAttachmentsAction } from "@/app/actions/referral-attachments";

type Attachment = { id: string; title: string; fileUrl: string; fileName: string };

// Simple inline WhatsApp glyph — lucide-react doesn't ship a WhatsApp icon.
function WhatsAppIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12.04 2c-5.52 0-10 4.48-10 10 0 1.76.46 3.48 1.34 5L2 22l5.17-1.35A9.96 9.96 0 0 0 12.04 22c5.52 0 10-4.48 10-10s-4.48-10-10-10Zm0 18.2c-1.6 0-3.17-.43-4.54-1.24l-.33-.2-3.07.8.82-3-.21-.34a8.17 8.17 0 0 1-1.26-4.37c0-4.53 3.68-8.21 8.21-8.21 4.53 0 8.21 3.68 8.21 8.21 0 4.53-3.68 8.35-8.21 8.35Zm4.5-6.15c-.25-.12-1.46-.72-1.68-.8-.23-.08-.39-.12-.56.12-.17.25-.64.8-.78.96-.14.17-.29.19-.53.06-.25-.12-1.05-.39-2-1.23-.74-.66-1.24-1.47-1.38-1.72-.14-.25-.02-.38.11-.5.11-.11.25-.29.37-.43.12-.14.17-.25.25-.41.08-.17.04-.31-.02-.43-.06-.12-.56-1.35-.77-1.85-.2-.48-.41-.42-.56-.42-.14 0-.31-.02-.47-.02-.17 0-.43.06-.66.31-.23.25-.86.84-.86 2.06s.88 2.4 1 2.56c.12.17 1.73 2.64 4.2 3.7.59.25 1.05.4 1.41.52.59.19 1.13.16 1.55.1.47-.07 1.46-.6 1.67-1.17.2-.58.2-1.08.14-1.17-.06-.1-.23-.16-.48-.28Z" />
    </svg>
  );
}

export function ShareReferralLink({ link }: { link: string }) {
  const [copied, setCopied] = useState(false);
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const pdfUrl = `${origin}/documents/business-plan.pdf`;
  const selected = attachments.filter((a) => selectedIds.has(a.id));
  const message = [
    `Join Digital Product Hub with my referral link: ${link}`,
    `See our business plan: ${pdfUrl}`,
    ...selected.map((a) => `${a.title}: ${origin}${a.fileUrl}`),
  ].join("\n");

  useEffect(() => {
    getActiveReferralAttachmentsAction().then(setAttachments).catch(() => {});
  }, []);

  function toggleAttachment(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API can fail/be unavailable; the link is still shown for manual copy.
    }
  }

  async function handleInstagram() {
    try {
      await navigator.clipboard.writeText(message);
    } catch {
      // Clipboard API can fail/be unavailable — the window still opens.
    }
    window.open("https://www.instagram.com/", "_blank", "noopener,noreferrer");
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2 rounded-lg border border-navy-200 bg-navy-50 p-3">
        <span className="break-all font-mono text-xs text-navy-700">{link}</span>
      </div>

      {attachments.length > 0 && (
        <div className="rounded-lg border border-navy-100 p-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-navy-500">Attach documents (optional)</p>
          <div className="mt-2 space-y-1.5">
            {attachments.map((a) => (
              <label key={a.id} className="flex cursor-pointer items-center gap-2 text-sm text-navy-700">
                <input type="checkbox" checked={selectedIds.has(a.id)} onChange={() => toggleAttachment(a.id)} />
                <Paperclip size={13} className="shrink-0 text-navy-400" />
                <span className="truncate">{a.title}</span>
              </label>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="secondary" onClick={handleCopy} className="gap-1.5">
          {copied ? <Check size={16} /> : <Link2 size={16} />}
          {copied ? "Copied!" : "Copy link"}
        </Button>
        <a href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noreferrer">
          <Button size="sm" variant="ghost" className="gap-1.5">
            <WhatsAppIcon />
            WhatsApp
          </Button>
        </a>
        <a href={`mailto:?subject=${encodeURIComponent("Join Digital Product Hub")}&body=${encodeURIComponent(message)}`}>
          <Button size="sm" variant="ghost" className="gap-1.5">
            <Mail size={16} />
            Email
          </Button>
        </a>
        <a
          href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(link)}&quote=${encodeURIComponent(message)}`}
          target="_blank"
          rel="noreferrer"
        >
          <Button size="sm" variant="ghost" className="gap-1.5">
            <Facebook size={16} />
            Facebook
          </Button>
        </a>
        <a
          href={`https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(message)}`}
          target="_blank"
          rel="noreferrer"
        >
          <Button size="sm" variant="ghost" className="gap-1.5">
            <Send size={16} />
            Telegram
          </Button>
        </a>
        <Button size="sm" variant="ghost" onClick={handleInstagram} className="gap-1.5">
          <Instagram size={16} />
          Instagram
        </Button>
      </div>
    </div>
  );
}
