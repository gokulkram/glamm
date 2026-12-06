"use client";

import { useEffect, useState } from "react";
import { Clock, Lock, Trophy } from "lucide-react";

function describeRemaining(msRemaining: number) {
  const totalMinutes = Math.max(0, Math.floor(msRemaining / 60_000));
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;
  return { totalMinutes, days, hours, minutes };
}

/**
 * Home page header box for the 50-day journey: the countdown, plus the Silver
 * and Bonus Points earned *within* the 50 days — "so far" while it runs, the
 * locked final result (and prize, if any) once it's over. The stat cards below
 * keep showing all-time balances with no limit.
 */
export function JourneyCountdown({
  registeredAt,
  journeyDays,
  silver,
  bonus,
  prize,
}: {
  registeredAt: string;
  journeyDays: number;
  /** Silver Points earned within the 50 days. */
  silver: number;
  /** Bonus Points earned within the 50 days. */
  bonus: number;
  /** e.g. "Mobile phone (₹50,000)" once a prize level is reached. */
  prize: string | null;
}) {
  const deadline = new Date(registeredAt).getTime() + journeyDays * 24 * 60 * 60 * 1000;
  // Minute-granularity display: a client/server clock skew of a few hundred ms
  // essentially never changes which minute is shown, so there's no need to
  // delay the first paint until after mount just to dodge a hydration mismatch.
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(interval);
  }, []);

  const msRemaining = deadline - now;
  const ended = msRemaining <= 0;
  const { totalMinutes, days, hours, minutes } = describeRemaining(msRemaining);

  return (
    <div
      className="flex items-stretch rounded-xl bg-white/10 text-right text-white ring-1 ring-white/10"
      title={ended ? undefined : `${totalMinutes.toLocaleString()} total minutes remaining`}
    >
      {/* Left: countdown */}
      <div className="flex flex-col items-end justify-center gap-0.5 px-4 py-2.5">
        <span className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wide text-white/70">
          {ended ? <Lock size={12} /> : <Clock size={12} />}
          {ended ? `${journeyDays}-Day Journey · Final` : `${journeyDays}-Day Journey`}
        </span>
        {ended ? (
          <span className="text-sm font-semibold">Journey complete</span>
        ) : (
          <>
            <span className="text-sm font-semibold">
              {days}d {hours}h {minutes}m left
            </span>
            <span className="text-[10px] text-white/60">{totalMinutes.toLocaleString()} minutes total</span>
          </>
        )}
      </div>

      <div className="my-2 w-px bg-white/15" />

      {/* Right: points earned within the 50 days */}
      <div className="flex flex-col items-end justify-center gap-0.5 px-4 py-2.5">
        <div className="flex items-stretch gap-3">
          <div className="text-right">
            <p className="text-[11px] font-medium uppercase tracking-wide text-white/70">Silver</p>
            <p className="text-lg font-bold leading-tight tabular-nums">{silver.toLocaleString("en-IN")}</p>
          </div>
          <div className="w-px bg-white/15" />
          <div className="text-right">
            <p className="text-[11px] font-medium uppercase tracking-wide text-white/70">Bonus</p>
            <p className="text-lg font-bold leading-tight tabular-nums">{bonus.toLocaleString("en-IN")}</p>
          </div>
        </div>
        <span className="text-[10px] text-white/60">
          {ended ? `Earned in your ${journeyDays} days` : `Earned in your ${journeyDays} days so far`}
        </span>
        {prize ? (
          <span className="mt-0.5 flex items-center gap-1 rounded-full bg-gold-400/90 px-2 py-0.5 text-[10px] font-semibold text-navy-950">
            <Trophy size={11} /> {ended ? "Prize" : "On track for"}: {prize}
          </span>
        ) : ended ? (
          <span className="text-[10px] text-white/60">No prize level reached</span>
        ) : null}
      </div>
    </div>
  );
}
