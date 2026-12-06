"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toggleRewardRule } from "@/app/actions/reward-rules";
import { Button } from "@/components/ui/button";

export function RewardRuleToggle({ ruleId, isEnabled }: { ruleId: string; isEnabled: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  if (isEnabled) {
    return (
      <Button
        size="sm"
        variant="secondary"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            await toggleRewardRule(ruleId, false, "");
            router.refresh();
          })
        }
      >
        {pending ? "Disabling..." : "Disable"}
      </Button>
    );
  }

  if (!open) {
    return (
      <Button size="sm" variant="secondary" onClick={() => setOpen(true)}>
        Enable...
      </Button>
    );
  }

  return (
    <div className="w-full max-w-md space-y-2 rounded-lg border border-red-200 bg-red-50 p-4">
      <p className="text-sm font-medium text-red-800">
        Do not enable this without documented legal approval for this specific rule.
      </p>
      <textarea
        value={note}
        onChange={(e) => setNote(e.target.value)}
        rows={3}
        placeholder='e.g. "Approved per [counsel]&apos;s memo dated 2026-10-27, ref #1234, covering this exact Silver Point rule."'
        className="w-full rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
      />
      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="flex gap-2">
        <Button
          size="sm"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              setError(null);
              const result = await toggleRewardRule(ruleId, true, note);
              if (!result.ok) {
                setError(result.error ?? "Could not enable this rule.");
                return;
              }
              router.refresh();
            })
          }
        >
          {pending ? "Enabling..." : "Confirm enable"}
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setOpen(false)}>
          Cancel
        </Button>
      </div>
    </div>
  );
}
