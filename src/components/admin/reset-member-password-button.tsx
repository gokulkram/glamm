"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { KeyRound } from "lucide-react";
import { resetMemberPasswordAction } from "@/app/actions/admin-members";

export function ResetMemberPasswordButton({ userId }: { userId: string }) {
  const router = useRouter();
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function handleClick() {
    if (!confirm("Reset this member's password to the platform default? They'll be emailed the new password.")) return;
    startTransition(async () => {
      const result = await resetMemberPasswordAction(userId);
      setMessage(result.ok ? "Password reset and emailed to the member." : result.error);
      router.refresh();
    });
  }

  return (
    <div>
      <button
        type="button"
        onClick={handleClick}
        disabled={pending}
        className="flex items-center gap-1.5 rounded-lg border border-navy-200 px-3 py-1.5 text-xs font-medium text-navy-700 hover:bg-navy-50 disabled:opacity-50"
      >
        <KeyRound size={13} />
        {pending ? "Resetting..." : "Reset Password"}
      </button>
      {message && <p className="mt-1 text-xs text-navy-500">{message}</p>}
    </div>
  );
}
