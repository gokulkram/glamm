"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { triggerDatabaseBackup } from "@/app/actions/security-admin";
import { Button } from "@/components/ui/button";

export function TriggerBackupButton() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <div>
      <Button
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            setError(null);
            setSuccess(null);
            const result = await triggerDatabaseBackup();
            if (!result.ok) {
              setError(result.error ?? "Backup failed.");
              return;
            }
            setSuccess(`Backup complete: ${result.filename}`);
            router.refresh();
          })
        }
      >
        {pending ? "Running backup..." : "Run backup now"}
      </Button>
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
      {success && <p className="mt-2 text-sm text-green-700">{success}</p>}
    </div>
  );
}
