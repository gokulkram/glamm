"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { requestRefund } from "@/app/actions/refunds";
import { Button } from "@/components/ui/button";

export function RefundButton({ orderId }: { orderId: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  if (!open) {
    return (
      <button type="button" className="text-sm text-red-600 underline" onClick={() => setOpen(true)}>
        Refund
      </button>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <input
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        placeholder="Refund reason"
        className="rounded border border-navy-200 px-2 py-1 text-xs"
      />
      <Button
        size="sm"
        variant="secondary"
        disabled={pending || !reason}
        onClick={() =>
          startTransition(async () => {
            setError(null);
            const result = await requestRefund(orderId, reason);
            if (!result.ok) setError(result.error ?? "Refund failed.");
            router.refresh();
          })
        }
      >
        {pending ? "Processing..." : "Confirm"}
      </Button>
      {error && <span className="text-xs text-red-600">{error}</span>}
    </div>
  );
}
