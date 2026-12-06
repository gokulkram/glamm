"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { decideWithdrawalRequest } from "@/app/actions/withdrawals";
import { Button } from "@/components/ui/button";

export function WithdrawalDecisionButtons({ requestId, rejectOnly = false }: { requestId: string; rejectOnly?: boolean }) {
  const router = useRouter();
  const [mode, setMode] = useState<"idle" | "approve" | "reject">("idle");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function submit(decision: "APPROVED" | "REJECTED") {
    startTransition(async () => {
      setError(null);
      const result = await decideWithdrawalRequest(requestId, decision, note);
      if (!result.ok) {
        setError(result.error ?? "Could not record this decision.");
        return;
      }
      setMode("idle");
      router.refresh();
    });
  }

  if (mode === "idle") {
    return (
      <div className="flex justify-end gap-2">
        {!rejectOnly && (
          <button type="button" className="text-xs font-medium text-green-700 underline" onClick={() => setMode("approve")}>
            Approve
          </button>
        )}
        <button type="button" className="text-xs font-medium text-red-600 underline" onClick={() => setMode("reject")}>
          Reject
        </button>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-end gap-2">
      <input
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder={mode === "approve" ? "Note (optional)" : "Reason for rejection"}
        className="rounded border border-navy-200 px-2 py-1 text-xs"
      />
      <Button size="sm" variant="secondary" disabled={pending || (mode === "reject" && !note)} onClick={() => submit(mode === "approve" ? "APPROVED" : "REJECTED")}>
        {pending ? "Saving..." : "Confirm"}
      </Button>
      <button type="button" className="text-xs text-navy-500" onClick={() => setMode("idle")}>
        Cancel
      </button>
      {error && <span className="text-xs text-red-600">{error}</span>}
    </div>
  );
}
