/** `color` must be a literal CSS color (hex/rgb) — it's inserted into an inline conic-gradient, so a Tailwind class name won't work there. `dotClass` is a Tailwind bg-* class for the legend dot and can use the same color family. */
export type NetworkLevelSlice = { label: string; count: number; color: string; dotClass: string };

export function NetworkStrengthDonut({ total, slices }: { total: number; slices: NetworkLevelSlice[] }) {
  let cumulativePercent = 0;
  const stops = slices.map((slice) => {
    const percent = total > 0 ? (slice.count / total) * 100 : 0;
    const start = cumulativePercent;
    cumulativePercent += percent;
    return `${slice.color} ${start}% ${cumulativePercent}%`;
  });
  const background = total > 0 ? `conic-gradient(${stops.join(", ")})` : "conic-gradient(#e2e8f0 0% 100%)";

  return (
    <div className="flex items-center gap-6">
      <div className="relative h-32 w-32 shrink-0 rounded-full" style={{ background }}>
        <div className="absolute inset-3 flex flex-col items-center justify-center rounded-full bg-white text-center">
          <p className="text-xl font-bold text-navy-900">{total.toLocaleString("en-IN")}</p>
          <p className="text-[10px] text-navy-500">Total Network</p>
        </div>
      </div>
      <div className="space-y-2">
        {slices.map((slice) => (
          <div key={slice.label} className="flex items-center gap-2 text-xs text-navy-700">
            <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${slice.dotClass}`} />
            <span className="w-16 shrink-0">{slice.label}</span>
            <span className="font-medium text-navy-900">
              {slice.count}
              {total > 0 && <span className="ml-1 text-navy-400">({((slice.count / total) * 100).toFixed(1)}%)</span>}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
