"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { matchListMembers } from "@/app/actions/matching";

export type MatchOption = { userId: string; label: string };

/** Pick a List B member for one List A member and place them into that vacant slot. */
export function MatchMemberForm({
  listAUserId,
  listAName,
  options,
}: {
  listAUserId: string;
  listAName: string;
  options: MatchOption[];
}) {
  const router = useRouter();
  const [target, setTarget] = useState(options[0]?.userId ?? "");
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  if (options.length === 0) {
    return <span className="text-xs text-navy-500">No List B slot available</span>;
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex items-center gap-2">
        <select
          value={target}
          disabled={pending}
          onChange={(e) => setTarget(e.target.value)}
          className="max-w-[220px] rounded-lg border border-navy-200 px-2 py-1.5 text-xs shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        >
          {options.map((o) => (
            <option key={o.userId} value={o.userId}>
              {o.label}
            </option>
          ))}
        </select>
        <button
          type="button"
          disabled={pending || !target}
          onClick={() => {
            const chosen = options.find((o) => o.userId === target);
            if (!window.confirm(`Place ${listAName} into the vacant slot of ${chosen?.label ?? "this member"}?`)) return;
            setError(null);
            startTransition(async () => {
              const res = await matchListMembers(listAUserId, target);
              if (!res.ok) setError(res.error ?? "Could not match.");
              router.refresh();
            });
          }}
          className="rounded-lg bg-navy-900 px-3 py-1.5 text-xs font-medium text-white shadow-sm transition-colors hover:bg-navy-800 disabled:opacity-50"
        >
          {pending ? "Matching…" : "Match"}
        </button>
      </div>
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}
