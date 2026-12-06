"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { updateCricketPaymentStatusAction } from "@/app/actions/cricket";

const OPTIONS = ["PENDING", "PAID", "WAIVED"] as const;

export function CricketPaymentStatusControl({ teamId, status }: { teamId: string; status: (typeof OPTIONS)[number] }) {
  const [value, setValue] = useState(status);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  function handleChange(next: (typeof OPTIONS)[number]) {
    setValue(next);
    setError(null);
    startTransition(async () => {
      const result = await updateCricketPaymentStatusAction(teamId, next);
      if (!result.ok) {
        setError(result.error);
        setValue(status);
        return;
      }
      router.refresh();
    });
  }

  return (
    <div className="flex items-center gap-2">
      <label htmlFor="paymentStatus" className="text-xs font-medium uppercase tracking-wide text-navy-500">
        Payment status
      </label>
      <select
        id="paymentStatus"
        value={value}
        disabled={pending}
        onChange={(e) => handleChange(e.target.value as (typeof OPTIONS)[number])}
        className="rounded-lg border border-navy-200 bg-white px-2.5 py-1.5 text-xs font-medium text-navy-700 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-50"
      >
        {OPTIONS.map((opt) => (
          <option key={opt} value={opt}>
            {opt}
          </option>
        ))}
      </select>
      {error && <span className="text-xs text-red-600">{error}</span>}
    </div>
  );
}
