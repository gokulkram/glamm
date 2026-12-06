"use client";

import { useState, useTransition } from "react";
import { recordTierGift, recordGoldenPayout, recordJourneyPrize } from "@/app/actions/benefit-achiever";

type Props =
  | { mode: "tier"; userId: string; tier: number; label: string }
  | { mode: "golden"; userId: string; maxAmount: number; label: string }
  | { mode: "journey"; userId: string; label: string };

const input =
  "w-full rounded-lg border border-navy-200 px-2.5 py-1.5 text-xs shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20";

/** "Record gift / payment" button that opens a small inline form for the reference, date and note. */
export function BenefitPayoutButton(props: Props) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const today = new Date().toISOString().slice(0, 10);

  function submit(formData: FormData) {
    setError(null);
    startTransition(async () => {
      const result =
        props.mode === "tier"
          ? await recordTierGift(props.userId, props.tier, formData)
          : props.mode === "golden"
            ? await recordGoldenPayout(props.userId, formData)
            : await recordJourneyPrize(props.userId, formData);
      if (!result.ok) setError(result.error ?? "Could not save.");
      else setOpen(false);
    });
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="whitespace-nowrap rounded-lg bg-green-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-green-700"
      >
        {props.label}
      </button>
    );
  }

  return (
    <form action={submit} className="w-56 space-y-1.5 rounded-lg border border-navy-100 bg-navy-50/60 p-2 text-left">
      {props.mode === "golden" && (
        <input name="amountInr" type="number" min={1} max={props.maxAmount} step="0.01" defaultValue={props.maxAmount} required className={input} aria-label="Amount paid (₹)" />
      )}
      <input
        name="transactionRef"
        placeholder={props.mode === "golden" ? "Transaction ID (required)" : "Reference (optional)"}
        required={props.mode === "golden"}
        className={input}
      />
      <input name="paidAt" type="date" defaultValue={today} max={today} className={input} aria-label="Date given" />
      <input name="note" placeholder="Note (optional)" className={input} />
      {error && <p className="text-xs text-red-600">{error}</p>}
      <div className="flex gap-1.5">
        <button type="submit" disabled={pending} className="flex-1 rounded-lg bg-green-600 px-2 py-1.5 text-xs font-semibold text-white hover:bg-green-700 disabled:opacity-60">
          {pending ? "Saving..." : "Save"}
        </button>
        <button type="button" onClick={() => setOpen(false)} className="rounded-lg border border-navy-200 bg-white px-2 py-1.5 text-xs text-navy-700">
          Cancel
        </button>
      </div>
    </form>
  );
}
