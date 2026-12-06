"use client";

import { useState, useTransition } from "react";
import { Check, X } from "lucide-react";
import { approvePhoto, rejectPhoto, type PhotoKind } from "@/app/actions/photo-approval";

export function PhotoApprovalActions({ userId, kind }: { userId: string; kind: PhotoKind }) {
  const [pending, startTransition] = useTransition();
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);

  function run(fn: () => Promise<{ ok: boolean; error?: string }>) {
    setError(null);
    startTransition(async () => {
      const result = await fn();
      if (!result.ok) setError(result.error ?? "Something went wrong.");
    });
  }

  if (rejecting) {
    return (
      <div className="space-y-2">
        <input
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Reason shown to the member (e.g. face not visible)"
          className="w-full rounded-lg border border-navy-200 px-3 py-1.5 text-xs shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          autoFocus
        />
        <div className="flex gap-2">
          <button
            type="button"
            disabled={pending}
            onClick={() => run(() => rejectPhoto(userId, kind, reason))}
            className="flex-1 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
          >
            {pending ? "Rejecting..." : "Confirm reject"}
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={() => setRejecting(false)}
            className="rounded-lg border border-navy-200 px-3 py-1.5 text-xs font-medium text-navy-700 hover:bg-navy-50"
          >
            Cancel
          </button>
        </div>
        {error && <p className="text-xs text-red-600">{error}</p>}
      </div>
    );
  }

  return (
    <div>
      <div className="flex gap-2">
        <button
          type="button"
          disabled={pending}
          onClick={() => run(() => approvePhoto(userId, kind))}
          className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-green-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-green-700 disabled:opacity-60"
        >
          <Check size={14} />
          {pending ? "Approving..." : "Approve"}
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={() => setRejecting(true)}
          className="flex flex-1 items-center justify-center gap-1 rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-60"
        >
          <X size={14} />
          Reject
        </button>
      </div>
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}
