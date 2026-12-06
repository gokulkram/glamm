import { Hourglass } from "lucide-react";

/** Shown in place of the level chart while a paid Direct Entry member waits to be matched. */
export function AwaitingMatchingNotice() {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-4 text-sm text-amber-900">
      <Hourglass size={18} className="mt-0.5 shrink-0 text-amber-600" />
      <div>
        <p className="font-semibold">Payment received — waiting for member matching</p>
        <p className="mt-1 text-amber-800">
          The admin is placing you under a member in the organization. Your level chart will appear here as soon as
          you&apos;re matched.
        </p>
      </div>
    </div>
  );
}
