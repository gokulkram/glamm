"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Ban, CheckCircle2, Loader2, Trash2 } from "lucide-react";
import {
  activatePendingRegistration,
  deactivatePendingRegistration,
  deletePendingRegistration,
} from "@/app/actions/pending-payment-admin";

/** Admin Activate / Deactivate / Delete for one unpaid registration. */
export function PendingRegistrationControls({
  orderId,
  memberLabel,
  deactivated,
}: {
  orderId: string;
  memberLabel: string;
  deactivated: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<"activate" | "deactivate" | "delete" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  function run(kind: "activate" | "deactivate" | "delete") {
    const prompts = {
      activate: `Activate ${memberLabel}?\n\nThey can log in again (straight to their payment page) and get a fresh 30 days to pay.`,
      deactivate: `Deactivate ${memberLabel}?\n\nThey won't be able to log in until you activate them again.`,
      delete: `Permanently delete ${memberLabel}?\n\nTheir account, unpaid order and registration details are removed. This can't be undone.`,
    };
    if (!window.confirm(prompts[kind])) return;
    setError(null);
    setBusy(kind);
    startTransition(async () => {
      const action =
        kind === "activate" ? activatePendingRegistration : kind === "deactivate" ? deactivatePendingRegistration : deletePendingRegistration;
      const res = await action(orderId);
      setBusy(null);
      if (!res.ok) setError(res.error);
      else router.refresh();
    });
  }

  const btn =
    "inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-medium shadow-sm transition-colors disabled:opacity-60";
  const icon = (kind: typeof busy, Icon: typeof Ban) => (busy === kind ? <Loader2 size={13} className="animate-spin" /> : <Icon size={13} />);

  return (
    <div>
      <div className="flex items-center gap-1.5 whitespace-nowrap">
        {deactivated ? (
          <button
            type="button"
            onClick={() => run("activate")}
            disabled={!!busy}
            className={`${btn} border-green-300 bg-green-50 text-green-800 hover:bg-green-100`}
          >
            {icon("activate", CheckCircle2)} Activate
          </button>
        ) : (
          <button
            type="button"
            onClick={() => run("deactivate")}
            disabled={!!busy}
            className={`${btn} border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100`}
          >
            {icon("deactivate", Ban)} Deactivate
          </button>
        )}
        <button
          type="button"
          onClick={() => run("delete")}
          disabled={!!busy}
          className={`${btn} border-rose-300 bg-white text-rose-700 hover:bg-rose-50`}
        >
          {icon("delete", Trash2)} Delete
        </button>
      </div>
      {error && <p className="mt-1 max-w-[16rem] whitespace-normal text-[11px] text-red-600">{error}</p>}
    </div>
  );
}
