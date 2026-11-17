"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Droplet } from "lucide-react";
import { setBloodDonorAvailabilityAction } from "@/app/actions/blood-bank";

export function DonorAvailabilityToggle({
  initialAvailable,
  hasBloodGroup,
}: {
  initialAvailable: boolean;
  hasBloodGroup: boolean;
}) {
  const router = useRouter();
  const [available, setAvailable] = useState(initialAvailable);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function handleToggle() {
    if (!hasBloodGroup && !available) {
      setError("Add your blood group on your Profile's Personal tab first.");
      return;
    }
    setError(null);
    const next = !available;
    startTransition(async () => {
      const result = await setBloodDonorAvailabilityAction(next);
      if (result.ok) {
        setAvailable(next);
        router.refresh();
      } else {
        setError(result.error);
      }
    });
  }

  return (
    <div className="flex items-center justify-between gap-4 rounded-xl border border-navy-100 bg-white p-4 shadow-sm">
      <div className="flex items-center gap-3">
        <span className={`flex h-10 w-10 items-center justify-center rounded-lg ${available ? "bg-red-100 text-red-600" : "bg-navy-100 text-navy-400"}`}>
          <Droplet size={18} />
        </span>
        <div>
          <p className="text-sm font-semibold text-navy-900">
            {available ? "You're listed as an available donor" : "Become an available donor"}
          </p>
          <p className="text-xs text-navy-500">
            {available ? "Your blood group and contact info are visible to blood seekers." : "Opt in to appear in donor search results."}
          </p>
          {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
        </div>
      </div>
      <button
        type="button"
        onClick={handleToggle}
        disabled={pending}
        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors disabled:opacity-50 ${available ? "bg-red-600" : "bg-navy-200"}`}
        aria-pressed={available}
        aria-label="Toggle blood donor availability"
      >
        <span
          className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${available ? "translate-x-5" : "translate-x-0.5"}`}
        />
      </button>
    </div>
  );
}
