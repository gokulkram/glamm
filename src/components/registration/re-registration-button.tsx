"use client";

import { useState, useTransition } from "react";
import { UserPlus, Smartphone } from "lucide-react";
import { createReRegistrationOrder, type ReEntryTarget } from "@/app/actions/registration";
import { Button } from "@/components/ui/button";
import type { ReEntryCandidate } from "@/lib/reentry/candidates";

const DEFAULT_AVATAR = "/avatars/default-avatar.svg";

export function ReRegistrationForm({
  amountInr,
  candidates,
  currentMobile,
}: {
  amountInr: number;
  candidates: ReEntryCandidate[];
  /** The member's mobile on file, shown pre-filled and editable. */
  currentMobile: string;
}) {
  const [selectedPlacementId, setSelectedPlacementId] = useState<string | null>(null);
  const [manualMemberId, setManualMemberId] = useState("");
  const [bonusMobile, setBonusMobile] = useState(currentMobile);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function selectCandidate(placementId: string) {
    setSelectedPlacementId((prev) => (prev === placementId ? null : placementId));
    setManualMemberId("");
  }

  function handleManualIdChange(value: string) {
    setManualMemberId(value);
    if (value.trim()) setSelectedPlacementId(null);
  }

  function handleClick() {
    setError(null);
    const target: ReEntryTarget = selectedPlacementId
      ? { placementId: selectedPlacementId }
      : manualMemberId.trim()
        ? { memberId: manualMemberId.trim() }
        : null;

    if (!/^\d{10,15}$/.test(bonusMobile.trim())) {
      setError("Enter a valid mobile number (10–15 digits) for bonus points.");
      return;
    }

    startTransition(async () => {
      const result = await createReRegistrationOrder(target, bonusMobile.trim());
      if (result.status === "error") setError(result.error);
    });
  }

  return (
    <div className="space-y-5">
      {candidates.length > 0 && (
        <div>
          <p className="text-sm font-medium text-navy-800">Place under an open re-entry slot in your downline</p>
          <p className="mt-0.5 text-xs text-navy-500">Optional — pick one, or leave this and enter a Member ID below.</p>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {candidates.map((candidate) => {
              const selected = selectedPlacementId === candidate.reEntryPlacementId;
              return (
                <button
                  key={candidate.reEntryPlacementId}
                  type="button"
                  onClick={() => selectCandidate(candidate.reEntryPlacementId)}
                  className={`flex items-center gap-2 rounded-lg border p-2 text-left transition-colors ${
                    selected ? "border-navy-900 bg-navy-50" : "border-navy-100 hover:bg-navy-50"
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={candidate.photoUrl ?? DEFAULT_AVATAR}
                    alt=""
                    className="h-9 w-9 shrink-0 rounded-full border border-navy-100 object-cover"
                  />
                  <span className="min-w-0">
                    <span className="block truncate text-xs font-semibold text-navy-900">{candidate.name}</span>
                    <span className="block font-mono text-[11px] text-navy-400">{candidate.memberId}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div>
        <label htmlFor="manualMemberId" className="block text-sm font-medium text-navy-800">
          Or enter an existing Member ID
        </label>
        <input
          id="manualMemberId"
          value={manualMemberId}
          onChange={(e) => handleManualIdChange(e.target.value)}
          placeholder="e.g. DPH123456"
          className="mt-1 w-full rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />
        <p className="mt-1 text-xs text-navy-500">
          Must be in your own downline, and have an open re-entry slot. Leave both blank for a fresh standalone position.
        </p>
      </div>

      <div>
        <label htmlFor="bonusMobile" className="block text-sm font-medium text-navy-800">
          Mobile number for bonus points <span className="text-red-500">*</span>
        </label>
        <div className="relative mt-1">
          <Smartphone size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-navy-400" />
          <input
            id="bonusMobile"
            value={bonusMobile}
            onChange={(e) => setBonusMobile(e.target.value.replace(/\D/g, "").slice(0, 15))}
            inputMode="numeric"
            autoComplete="tel"
            placeholder="98XXXXXXXX"
            className="w-full rounded-lg border border-navy-200 py-2 pl-9 pr-3 text-sm shadow-sm transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>
        <p className="mt-1 text-xs text-navy-500">
          {bonusMobile === currentMobile
            ? "Your current mobile number. Change it if you want a different number recorded for this order."
            : "Changed for this order only. Your account mobile stays the same."}{" "}
          Bonus points always go to your own account.
        </p>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <Button className="flex w-full items-center justify-center gap-1.5" onClick={handleClick} disabled={pending}>
        <UserPlus size={15} />
        {pending ? "Creating order..." : `Place a new ₹${amountInr} order`}
      </Button>
    </div>
  );
}
