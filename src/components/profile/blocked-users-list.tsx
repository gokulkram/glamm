"use client";

import { useEffect, useState, useTransition } from "react";
import { User, ShieldOff } from "lucide-react";
import { getBlockedUsersAction, unblockUserAction } from "@/app/actions/chat";

type BlockedUser = { userId: string; name: string; memberId: string; photoUrl: string | null };

export function BlockedUsersList() {
  const [blocked, setBlocked] = useState<BlockedUser[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startAction] = useTransition();

  useEffect(() => {
    getBlockedUsersAction().then((result) => {
      if (result.ok) setBlocked(result.blocked);
      else setError(result.error);
    });
  }, []);

  function handleUnblock(userId: string) {
    startAction(async () => {
      const result = await unblockUserAction(userId);
      if (result.ok) {
        setBlocked((prev) => prev?.filter((b) => b.userId !== userId) ?? null);
      } else {
        setError(result.error);
      }
    });
  }

  return (
    <div>
      <h3 className="text-sm font-semibold text-navy-900">Blocked members</h3>
      <p className="mt-1 text-xs text-navy-500">
        Blocked members can&apos;t message you, send you friend requests, or see your online status in chat.
      </p>

      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}

      {blocked === null ? (
        <p className="mt-3 text-sm text-navy-400">Loading...</p>
      ) : blocked.length === 0 ? (
        <p className="mt-3 text-sm text-navy-500">You haven&apos;t blocked anyone.</p>
      ) : (
        <div className="mt-3 space-y-2">
          {blocked.map((b) => (
            <div key={b.userId} className="flex items-center gap-3 rounded-lg border border-navy-100 p-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-navy-50 text-navy-400">
                {b.photoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={b.photoUrl} alt="" className="h-full w-full object-cover" />
                ) : (
                  <User size={18} />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-navy-900">{b.name}</p>
                <p className="truncate text-xs font-mono text-navy-400">{b.memberId}</p>
              </div>
              <button
                onClick={() => handleUnblock(b.userId)}
                disabled={pending}
                className="flex items-center gap-1.5 rounded-lg border border-navy-200 px-3 py-1.5 text-xs font-medium text-navy-700 hover:bg-navy-50 disabled:opacity-50"
              >
                <ShieldOff size={13} />
                Unblock
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
