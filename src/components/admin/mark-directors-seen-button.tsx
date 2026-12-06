"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { markDirectorsSeenAction } from "@/app/actions/admin-alerts";

export function MarkDirectorsSeenButton() {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() =>
        start(async () => {
          await markDirectorsSeenAction();
          router.refresh();
        })
      }
      className="rounded-lg border border-navy-200 bg-white px-3 py-1.5 text-xs font-medium text-navy-700 hover:bg-navy-50 disabled:opacity-50"
    >
      {pending ? "Saving…" : "Mark as seen"}
    </button>
  );
}
