"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { setBankAccountVerified } from "@/app/actions/withdrawals";

export function VerifyBankAccountButton({ userId, isVerified }: { userId: string; isVerified: boolean }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          await setBankAccountVerified(userId, !isVerified);
          router.refresh();
        })
      }
      className={`rounded-full px-2.5 py-1 text-[10px] font-medium ${
        isVerified ? "bg-green-100 text-green-700 hover:bg-green-200" : "bg-amber-100 text-amber-700 hover:bg-amber-200"
      }`}
    >
      {pending ? "..." : isVerified ? "Verified — click to unverify" : "Not verified — click to verify"}
    </button>
  );
}
