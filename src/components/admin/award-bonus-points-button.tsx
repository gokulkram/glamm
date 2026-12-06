"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { awardUpiBonusPoints } from "@/app/actions/payments";
import { Button } from "@/components/ui/button";

export function AwardBonusPointsButton({ paymentId }: { paymentId: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <div className="flex flex-col items-end gap-1">
      <Button
        size="sm"
        variant="secondary"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            setError(null);
            const result = await awardUpiBonusPoints(paymentId);
            if (!result.ok) {
              setError(result.error ?? "Could not award points.");
              return;
            }
            router.refresh();
          })
        }
      >
        {pending ? "Awarding..." : "Award 3 Bonus Points"}
      </Button>
      {error && <span className="text-xs text-red-600">{error}</span>}
    </div>
  );
}
