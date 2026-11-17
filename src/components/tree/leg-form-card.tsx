"use client";

import { useState } from "react";
import Link from "next/link";
import { UserPlus, Copy, Check } from "lucide-react";
import { ShareMenuButton } from "@/components/tree/share-menu-button";
import { TreeModal } from "@/components/tree/tree-modal";

const DEFAULT_AVATAR = "/avatars/default-avatar.svg";

export type LegSlot =
  | { position: number; filled: true; memberId: string; name: string; photoUrl: string | null; status: string }
  | { position: number; filled: false };

export function LegFormCard({
  slot,
  registerHref,
  shareLink,
  viewerUserId,
  variant = "main",
  ownerMemberId,
}: {
  slot: LegSlot;
  registerHref: string;
  shareLink: string;
  viewerUserId?: string;
  /** "reentry" is a read-only variant for re-entry placements: no tree drill-down, no new-member registration — an open slot is filled by another existing member re-entering under this Member ID. */
  variant?: "main" | "reentry";
  /** variant="reentry" only: the Member ID someone should manually enter to claim an open slot here. */
  ownerMemberId?: string;
}) {
  const [showTree, setShowTree] = useState(false);
  const [copied, setCopied] = useState(false);

  async function handleCopyId() {
    if (!ownerMemberId) return;
    try {
      await navigator.clipboard.writeText(ownerMemberId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API can fail/be unavailable; nothing further to do here.
    }
  }

  if (slot.filled) {
    return (
      <div className="flex flex-col items-center rounded-2xl border border-navy-100 bg-white p-5 text-center shadow-sm">
        <span className="rounded-full bg-navy-900/5 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-navy-600">
          Leg {slot.position}
        </span>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={slot.photoUrl ?? DEFAULT_AVATAR}
          alt=""
          className="mt-3 h-14 w-14 rounded-full border border-navy-100 object-cover"
        />
        <p className="mt-2 text-sm font-semibold text-navy-900">{slot.name}</p>
        <p className="font-mono text-xs text-navy-400">{slot.memberId}</p>

        {variant === "reentry" ? (
          <span className="mt-2 rounded-full bg-green-100 px-2 py-0.5 text-[11px] font-medium text-green-700">
            Filled
          </span>
        ) : (
          <>
            <button
              type="button"
              onClick={() => setShowTree(true)}
              title="View their tree and register a new member under them"
              className="mt-3 flex h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-navy-900 px-3 text-xs font-medium text-white shadow-sm transition-all hover:-translate-y-0.5 hover:bg-navy-800"
            >
              View Tree
            </button>
            {showTree && (
              <TreeModal focusMemberId={slot.memberId} viewerUserId={viewerUserId} onClose={() => setShowTree(false)} />
            )}
          </>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center rounded-2xl border border-navy-100 bg-white p-5 text-center shadow-sm">
      <span className="rounded-full bg-navy-900/5 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-navy-600">
        Leg {slot.position}
      </span>

      <div className="mt-3 flex h-14 w-14 items-center justify-center rounded-full border-2 border-dashed border-navy-200 text-navy-300">
        <UserPlus size={22} />
      </div>
      <p className="mt-2 text-sm font-medium text-navy-700">Open slot</p>

      {variant === "reentry" ? (
        <>
          <p className="text-xs text-navy-400">Another member can re-enter under this Member ID.</p>
          <button
            type="button"
            onClick={handleCopyId}
            disabled={!ownerMemberId}
            className="mt-3 flex h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-navy-200 px-3 text-xs font-medium text-navy-700 hover:bg-navy-50 disabled:opacity-50"
          >
            {copied ? <Check size={13} /> : <Copy size={13} />}
            {copied ? "Copied!" : `Copy ${ownerMemberId ?? "ID"}`}
          </button>
        </>
      ) : (
        <>
          <p className="text-xs text-navy-400">No one placed here yet.</p>
          <div className="mt-3 flex w-full min-w-0 gap-2">
            <Link href={registerHref} className="min-w-0 flex-1">
              <button className="flex h-9 w-full min-w-0 items-center justify-center gap-1 rounded-lg bg-navy-900 px-2 text-xs font-medium text-white shadow-sm transition-all hover:-translate-y-0.5 hover:bg-navy-800">
                <UserPlus size={13} className="shrink-0" />
                <span className="truncate">Register</span>
              </button>
            </Link>
            <ShareMenuButton link={shareLink} className="min-w-0 flex-1" />
          </div>
        </>
      )}
    </div>
  );
}
