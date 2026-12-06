"use client";

import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";

/** Goes to the previous page; falls back to `fallbackHref` when the page was opened directly (no history). */
export function BackButton({ fallbackHref = "/", label = "Back" }: { fallbackHref?: string; label?: string }) {
  const router = useRouter();

  return (
    <button
      type="button"
      onClick={() => {
        if (window.history.length > 1) router.back();
        else router.push(fallbackHref);
      }}
      className="inline-flex items-center gap-1.5 rounded-lg border border-navy-200 bg-white px-3 py-1.5 text-sm font-medium text-navy-700 shadow-sm transition-all hover:-translate-y-0.5 hover:bg-navy-50 hover:shadow-md"
    >
      <ArrowLeft className="h-4 w-4" />
      {label}
    </button>
  );
}
