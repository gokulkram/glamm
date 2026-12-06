"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { markWithdrawalPaid } from "@/app/actions/withdrawals";
import { Button } from "@/components/ui/button";

export function MarkWithdrawalPaidButton({ requestId }: { requestId: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [reference, setReference] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  if (!open) {
    return (
      <button type="button" className="text-xs font-medium text-indigo-600 underline" onClick={() => setOpen(true)}>
        Mark as paid
      </button>
    );
  }

  return (
    <div className="flex items-center justify-end gap-2">
      <input
        value={reference}
        onChange={(e) => setReference(e.target.value)}
        placeholder="Bank reference / UTR"
        className="rounded border border-navy-200 px-2 py-1 text-xs"
      />
      <Button
        size="sm"
        variant="secondary"
        disabled={pending || !reference}
        onClick={() =>
          startTransition(async () => {
            setError(null);
            const result = await markWithdrawalPaid(requestId, reference);
            if (!result.ok) {
              setError(result.error ?? "Could not record this payment.");
              return;
            }
            router.refresh();
          })
        }
      >
        {pending ? "Saving..." : "Confirm paid"}
      </Button>
      {error && <span className="text-xs text-red-600">{error}</span>}
    </div>
  );
}
