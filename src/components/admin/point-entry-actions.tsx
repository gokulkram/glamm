"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { setPointEntryStatus } from "@/app/actions/points";

export function PointEntryActions({
  ledgerType,
  entryId,
  status,
}: {
  ledgerType: "silver" | "golden";
  entryId: string;
  status: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  if (status !== "PENDING") {
    return <span className="text-xs text-navy-500">{status}</span>;
  }

  function act(next: "APPROVED" | "REVERSED") {
    startTransition(async () => {
      await setPointEntryStatus(ledgerType, entryId, next);
      router.refresh();
    });
  }

  return (
    <div className="flex gap-2">
      <button
        type="button"
        disabled={pending}
        onClick={() => act("APPROVED")}
        className="text-xs font-medium text-green-700 underline disabled:opacity-50"
      >
        Approve
      </button>
      <button
        type="button"
        disabled={pending}
        onClick={() => act("REVERSED")}
        className="text-xs font-medium text-red-700 underline disabled:opacity-50"
      >
        Reverse
      </button>
    </div>
  );
}
