"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { advanceWithdrawalStatus } from "@/app/actions/withdrawals";

/** "Start review" (Pending → Under Review) or "Start processing" (Approved → Processing). */
export function WithdrawalStepButton({ requestId, next }: { requestId: string; next: "UNDER_REVIEW" | "PROCESSING" }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <span className="inline-flex items-center gap-2">
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          start(async () => {
            setError(null);
            const res = await advanceWithdrawalStatus(requestId, next);
            if (!res.ok) setError(res.error ?? "Could not update.");
            router.refresh();
          })
        }
        className="text-xs font-medium text-sky-700 underline disabled:opacity-50"
      >
        {pending ? "Saving…" : next === "UNDER_REVIEW" ? "Start review" : "Start processing"}
      </button>
      {error && <span className="text-xs text-red-600">{error}</span>}
    </span>
  );
}
