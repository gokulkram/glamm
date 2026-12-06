"use client";

import { useEffect, useState } from "react";
import { Clock } from "lucide-react";

function describeRemaining(msRemaining: number) {
  const totalMinutes = Math.max(0, Math.floor(msRemaining / 60_000));
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;
  return { totalMinutes, days, hours, minutes };
}

export function JourneyCountdown({ registeredAt, journeyDays }: { registeredAt: string; journeyDays: number }) {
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
  if (msRemaining <= 0) {
    return (
      <div className="flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-xs font-medium text-white/80">
        <Clock size={13} />
        50-day journey complete
      </div>
    );
  }

  const { totalMinutes, days, hours, minutes } = describeRemaining(msRemaining);

  return (
    <div
      className="flex flex-col items-end gap-0.5 rounded-xl bg-white/10 px-3 py-2 text-right text-white"
      title={`${totalMinutes.toLocaleString()} total minutes remaining`}
    >
      <span className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wide text-white/70">
        <Clock size={12} />
        50-Day Journey
      </span>
      <span className="text-sm font-semibold">
        {days}d {hours}h {minutes}m left
      </span>
      <span className="text-[10px] text-white/60">{totalMinutes.toLocaleString()} minutes total</span>
    </div>
  );
}
