"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle } from "lucide-react";
import { restoreDatabaseBackupAction } from "@/app/actions/security-admin";
import { Button } from "@/components/ui/button";

export function RestoreBackupControl({ filename }: { filename: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [pending, startTransition] = useTransition();

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-50"
      >
        Restore
      </button>
    );
  }

  if (success) {
    return <p className="text-xs font-medium text-green-700">Restored.</p>;
  }

  return (
    <div className="w-72 rounded-lg border border-rose-200 bg-rose-50 p-3 text-left">
      <p className="flex items-center gap-1.5 text-xs font-semibold text-rose-800">
        <AlertTriangle size={13} />
        This replaces ALL live data
      </p>
      <p className="mt-1 text-[11px] text-rose-700">
        Everything added since this backup was taken will be permanently lost. To confirm, type the
        filename exactly:
      </p>
      <p className="mt-1 break-all font-mono text-[11px] text-rose-900">{filename}</p>
      <input
        value={confirmText}
        onChange={(e) => setConfirmText(e.target.value)}
        placeholder="Type the filename"
        className="mt-2 w-full rounded-md border border-rose-300 px-2 py-1.5 text-xs shadow-sm focus:border-rose-500 focus:outline-none focus:ring-1 focus:ring-rose-500"
      />
      {error && <p className="mt-1.5 text-[11px] text-red-700">{error}</p>}
      <div className="mt-2 flex gap-2">
        <Button
          size="sm"
          variant="danger"
          disabled={pending || confirmText !== filename}
          onClick={() =>
            startTransition(async () => {
              setError(null);
              const result = await restoreDatabaseBackupAction(filename, confirmText);
              if (!result.ok) {
                setError(result.error ?? "Restore failed.");
                return;
              }
              setSuccess(true);
              router.refresh();
            })
          }
        >
          {pending ? "Restoring..." : "Confirm restore"}
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => {
            setOpen(false);
            setConfirmText("");
            setError(null);
          }}
        >
          Cancel
        </Button>
      </div>
    </div>
  );
}
