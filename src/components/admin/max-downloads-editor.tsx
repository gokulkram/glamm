"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { setDownloadEntitlementMaxDownloads } from "@/app/actions/products";

export function MaxDownloadsEditor({ entitlementId, maxDownloads }: { entitlementId: string; maxDownloads: number }) {
  const router = useRouter();
  const [value, setValue] = useState(String(maxDownloads));
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function handleSave() {
    setError(null);
    startTransition(async () => {
      const result = await setDownloadEntitlementMaxDownloads(entitlementId, Number(value));
      if (!result.ok) {
        setError(result.error ?? "Could not save.");
        return;
      }
      router.refresh();
    });
  }

  return (
    <div className="flex items-center gap-1.5">
      <input
        type="number"
        min={0}
        max={100}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        className="w-16 rounded-lg border border-navy-200 px-2 py-1 text-sm"
      />
      <button
        type="button"
        onClick={handleSave}
        disabled={pending || Number(value) === maxDownloads}
        className="rounded-lg bg-navy-900 px-2 py-1 text-xs font-medium text-white hover:bg-navy-800 disabled:opacity-50"
      >
        {pending ? "Saving..." : "Save"}
      </button>
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}
