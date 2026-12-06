"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { cancelWithdrawalRequest } from "@/app/actions/withdrawals";

export function CancelWithdrawalButton({ requestId }: { requestId: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <span>
      <button
        type="button"
        disabled={pending}
        onClick={() => {
          if (!window.confirm("Cancel this withdrawal request? The amount goes back to your available balance.")) return;
          start(async () => {
            const res = await cancelWithdrawalRequest(requestId);
            if (!res.ok) setError(res.error ?? "Could not cancel.");
            router.refresh();
          });
        }}
        className="text-xs font-medium text-rose-600 underline disabled:opacity-50"
      >
        {pending ? "Cancelling…" : "Cancel"}
      </button>
      {error && <span className="ml-2 text-xs text-red-600">{error}</span>}
    </span>
  );
}
