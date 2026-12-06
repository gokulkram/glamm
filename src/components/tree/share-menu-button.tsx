"use client";

import { useEffect, useRef, useState } from "react";
import { Share2, Check, Link2, Mail, Facebook, Send, Instagram, Paperclip } from "lucide-react";
import { getActiveReferralAttachmentsAction } from "@/app/actions/referral-attachments";

type Attachment = { id: string; title: string; fileUrl: string; fileName: string };

function buildMessage(link: string, pdfUrl: string, selected: Attachment[], origin: string) {
  const lines = [`Join Digital Product Hub with my referral link: ${link}`, `See our business plan: ${pdfUrl}`];
  for (const a of selected) lines.push(`${a.title}: ${origin}${a.fileUrl}`);
  return lines.join("\n");
}

// Simple inline WhatsApp glyph — lucide-react doesn't ship a WhatsApp icon.
function WhatsAppIcon({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12.04 2c-5.52 0-10 4.48-10 10 0 1.76.46 3.48 1.34 5L2 22l5.17-1.35A9.96 9.96 0 0 0 12.04 22c5.52 0 10-4.48 10-10s-4.48-10-10-10Zm0 18.2c-1.6 0-3.17-.43-4.54-1.24l-.33-.2-3.07.8.82-3-.21-.34a8.17 8.17 0 0 1-1.26-4.37c0-4.53 3.68-8.21 8.21-8.21 4.53 0 8.21 3.68 8.21 8.21 0 4.53-3.68 8.35-8.21 8.35Zm4.5-6.15c-.25-.12-1.46-.72-1.68-.8-.23-.08-.39-.12-.56.12-.17.25-.64.8-.78.96-.14.17-.29.19-.53.06-.25-.12-1.05-.39-2-1.23-.74-.66-1.24-1.47-1.38-1.72-.14-.25-.02-.38.11-.5.11-.11.25-.29.37-.43.12-.14.17-.25.25-.41.08-.17.04-.31-.02-.43-.06-.12-.56-1.35-.77-1.85-.2-.48-.41-.42-.56-.42-.14 0-.31-.02-.47-.02-.17 0-.43.06-.66.31-.23.25-.86.84-.86 2.06s.88 2.4 1 2.56c.12.17 1.73 2.64 4.2 3.7.59.25 1.05.4 1.41.52.59.19 1.13.16 1.55.1.47-.07 1.46-.6 1.67-1.17.2-.58.2-1.08.14-1.17-.06-.1-.23-.16-.48-.28Z" />
    </svg>
  );
}

export function ShareMenuButton({ link, className }: { link: string; className?: string }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const ref = useRef<HTMLDivElement>(null);
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const pdfUrl = `${origin}/documents/business-plan.pdf`;
  const selected = attachments.filter((a) => selectedIds.has(a.id));
  const message = buildMessage(link, pdfUrl, selected, origin);

  useEffect(() => {
    getActiveReferralAttachmentsAction().then(setAttachments).catch(() => {});
  }, []);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (ref.current && !ref.current.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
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
      await navigator.clipboard.writeText(message);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API can fail/be unavailable; nothing further to do here.
    }
    setOpen(false);
  }

  async function handleInstagram() {
    try {
      await navigator.clipboard.writeText(message);
    } catch {
      // Clipboard API can fail/be unavailable — the window still opens.
    }
    window.open("https://www.instagram.com/", "_blank", "noopener,noreferrer");
    setOpen(false);
  }

  const options = [
    {
      label: "Email",
      icon: Mail,
      href: `mailto:?subject=${encodeURIComponent("Join Digital Product Hub")}&body=${encodeURIComponent(message)}`,
    },
    {
      label: "WhatsApp",
      icon: WhatsAppIcon,
      href: `https://wa.me/?text=${encodeURIComponent(message)}`,
    },
    {
      label: "Facebook",
      icon: Facebook,
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(link)}&quote=${encodeURIComponent(message)}`,
    },
    {
      label: "Telegram",
      icon: Send,
      href: `https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(message)}`,
    },
  ];

  return (
    <div ref={ref} className={`relative ${className ?? ""}`}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="box-border flex h-9 w-full min-w-0 items-center justify-center gap-1 rounded-lg border border-navy-200 px-2 text-xs font-medium text-navy-700 hover:bg-navy-50"
      >
        <Share2 size={13} className="shrink-0" />
        <span className="truncate">Share</span>
      </button>

      {open && (
        <div className="absolute left-1/2 top-full z-50 mt-2 w-56 -translate-x-1/2 overflow-hidden rounded-xl border border-navy-100 bg-white py-1.5 text-left shadow-premium animate-scale-in">
          {attachments.length > 0 && (
            <>
              <p className="px-4 pb-1 pt-1 text-[10px] font-semibold uppercase tracking-wide text-navy-400">
                Attach documents
              </p>
              {attachments.map((a) => (
                <label
                  key={a.id}
                  className="flex cursor-pointer items-center gap-2 px-4 py-1.5 text-sm text-navy-700 hover:bg-navy-50"
                >
                  <input
                    type="checkbox"
                    checked={selectedIds.has(a.id)}
                    onChange={() => toggleAttachment(a.id)}
                    className="shrink-0"
                  />
                  <Paperclip size={13} className="shrink-0 text-navy-400" />
                  <span className="truncate">{a.title}</span>
                </label>
              ))}
              <div className="my-1 border-t border-navy-100" />
            </>
          )}
          {options.map((option) => {
            const Icon = option.icon;
            return (
              <a
                key={option.label}
                href={option.href}
                target="_blank"
                rel="noreferrer"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2 px-4 py-2 text-sm text-navy-700 hover:bg-navy-50 hover:text-navy-900"
              >
                <Icon size={14} />
                {option.label}
              </a>
            );
          })}
          <button
            type="button"
            onClick={handleInstagram}
            className="flex w-full items-center gap-2 px-4 py-2 text-left text-sm text-navy-700 hover:bg-navy-50 hover:text-navy-900"
          >
            <Instagram size={14} />
            Instagram
          </button>
          <div className="my-1 border-t border-navy-100" />
          <button
            type="button"
            onClick={handleCopy}
            className="flex w-full items-center gap-2 px-4 py-2 text-left text-sm text-navy-700 hover:bg-navy-50 hover:text-navy-900"
          >
            {copied ? <Check size={14} /> : <Link2 size={14} />}
            {copied ? "Copied!" : "Copy link"}
          </button>
        </div>
      )}
    </div>
  );
}
