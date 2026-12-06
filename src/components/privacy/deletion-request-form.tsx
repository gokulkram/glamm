"use client";

import { useState, useTransition } from "react";
import { requestAccountDeletion } from "@/app/actions/privacy";
import { Button } from "@/components/ui/button";

export function DeletionRequestForm() {
  const [reason, setReason] = useState("");
  const [result, setResult] = useState<{ ok: boolean; error?: string } | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <div className="space-y-2">
      <textarea
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        rows={2}
        placeholder="Optional: tell us why (helps us improve)"
        className="w-full rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
      />
      <Button
        variant="secondary"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            const r = await requestAccountDeletion(reason);
            setResult(r);
          })
        }
      >
        {pending ? "Submitting..." : "Request account deletion"}
      </Button>
      {result && (
        <p className={`text-sm ${result.ok ? "text-green-700" : "text-red-600"}`}>
          {result.ok
            ? "Request submitted. An admin will review it — see your Support Tickets for updates."
            : result.error}
        </p>
      )}
    </div>
  );
}
