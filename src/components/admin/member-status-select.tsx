"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { setUserStatus } from "@/app/actions/members";

const STATUSES = ["PENDING", "ACTIVE", "SUSPENDED", "INACTIVE"] as const;

export function MemberStatusSelect({
  userId,
  status,
}: {
  userId: string;
  status: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <select
      value={status}
      disabled={pending}
      onChange={(e) => {
        const next = e.target.value as (typeof STATUSES)[number];
        startTransition(async () => {
          await setUserStatus(userId, next);
          router.refresh();
        });
      }}
      className="rounded border border-navy-200 px-2 py-1 text-xs"
    >
      {STATUSES.map((s) => (
        <option key={s} value={s}>
          {s}
        </option>
      ))}
    </select>
  );
}
