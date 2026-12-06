import { Trophy, Clock, CheckCircle2 } from "lucide-react";
import { JOURNEY_DAYS, inr, type JourneyResult } from "@/lib/benefit-achiever";

/**
 * The member's 50-day journey result: Silver and Bonus Points earned by the end
 * of day 50, and the prize (if any). Before day 50 it only says when the result
 * will be ready.
 */
export function JourneyResultCard({
  result,
  prizeGivenOn,
  viewer,
}: {
  result: JourneyResult;
  prizeGivenOn?: Date | null;
  viewer: "member" | "admin";
}) {
  if (!result.ended) {
    return (
      <div className="flex items-center gap-2 rounded-xl border border-navy-100 bg-white px-4 py-3 text-sm text-navy-600">
        <Clock size={15} className="shrink-0 text-navy-400" />
        {JOURNEY_DAYS}-day journey result will be shown after {result.endsAt.toLocaleDateString("en-IN")}.
      </div>
    );
  }

  const p = result.prize;
  return (
    <div className={`rounded-xl border p-5 ${p ? "border-amber-200 bg-amber-50/60" : "border-navy-100 bg-white"}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="flex items-center gap-1.5 text-sm font-semibold text-navy-900">
            <Trophy size={16} className="text-amber-500" />
            {JOURNEY_DAYS}-day journey result
          </h3>
          <p className="mt-0.5 text-xs text-navy-500">
            Registered {result.registeredAt.toLocaleDateString("en-IN")} · Day {JOURNEY_DAYS} ended {result.endsAt.toLocaleDateString("en-IN")}
            {result.recordedAt && <> · Final result, recorded {result.recordedAt.toLocaleDateString("en-IN")}</>}
          </p>
        </div>
        {p ? (
          <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
            Prize: {p.prize} ({inr(p.valueInr)})
          </span>
        ) : (
          <span className="rounded-full bg-navy-100 px-3 py-1 text-xs font-medium text-navy-600">No prize level reached</span>
        )}
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 sm:max-w-sm">
        <div className="rounded-lg bg-white/80 p-3">
          <p className="text-xs font-medium uppercase tracking-wide text-navy-500">Silver Points</p>
          <p className="mt-0.5 text-xl font-bold tabular-nums text-navy-900">{result.silver.toLocaleString("en-IN")}</p>
        </div>
        <div className="rounded-lg bg-white/80 p-3">
          <p className="text-xs font-medium uppercase tracking-wide text-navy-500">Bonus Points</p>
          <p className="mt-0.5 text-xl font-bold tabular-nums text-navy-900">{result.bonus.toLocaleString("en-IN")}</p>
        </div>
      </div>

      {p && (
        <p className="mt-3 flex items-center gap-1.5 text-xs text-navy-600">
          {prizeGivenOn ? (
            <>
              <CheckCircle2 size={13} className="text-green-600" /> Prize handed over on {prizeGivenOn.toLocaleDateString("en-IN")}.
            </>
          ) : viewer === "admin" ? (
            <>Prize not yet recorded as given. Record it from Achiever → Page 6.</>
          ) : (
            <>The company will contact you about your prize.</>
          )}
        </p>
      )}
    </div>
  );
}
