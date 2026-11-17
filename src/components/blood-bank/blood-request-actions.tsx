"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { HeartHandshake, Check, CheckCircle2 } from "lucide-react";
import { respondToBloodRequestAction, acceptDonorAction, markDonatedAction } from "@/app/actions/blood-bank";

export function RespondButton({ requestId }: { requestId: string }) {
  const router = useRouter();
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function handleClick() {
    setError(null);
    startTransition(async () => {
      const result = await respondToBloodRequestAction(requestId);
      if (result.ok) {
        setDone(true);
        router.refresh();
      } else {
        setError(result.error);
      }
    });
  }

  if (done) {
    return (
      <span className="flex items-center gap-1.5 text-xs font-medium text-green-700">
        <Check size={13} /> Offered to help
      </span>
    );
  }

  return (
    <div>
      <button
        type="button"
        onClick={handleClick}
        disabled={pending}
        className="flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-50"
      >
        <HeartHandshake size={13} />
        {pending ? "Sending..." : "I can donate"}
      </button>
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}

export function AcceptDonorButton({ responseId }: { responseId: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function handleClick() {
    startTransition(async () => {
      const result = await acceptDonorAction(responseId);
      if (result.ok) router.refresh();
    });
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={pending}
      className="flex items-center gap-1.5 rounded-lg bg-navy-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-navy-800 disabled:opacity-50"
    >
      <Check size={13} />
      {pending ? "Accepting..." : "Accept donor"}
    </button>
  );
}

export function MarkDonatedButton({ responseId }: { responseId: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function handleClick() {
    if (!confirm("Confirm the donation actually happened? This marks the request fulfilled and awards the donor's bonus points (if enabled).")) return;
    startTransition(async () => {
      const result = await markDonatedAction(responseId);
      if (result.ok) router.refresh();
    });
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={pending}
      className="flex items-center gap-1.5 rounded-lg bg-green-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-green-700 disabled:opacity-50"
    >
      <CheckCircle2 size={13} />
      {pending ? "Saving..." : "Mark donated"}
    </button>
  );
}
