import type { LevelChartRow } from "@/lib/level-chart";
import { generateInitialsAvatarSvg } from "@/lib/avatar-generator";

const DEFAULT_AVATAR = "/avatars/default-avatar.svg";

const SAMPLE_FIRST_NAMES = ["Aarav", "Priya", "Rohan", "Ananya", "Vikram", "Divya", "Karthik", "Meera", "Suresh"];
const SAMPLE_LAST_NAMES = ["Sharma", "Reddy", "Nair", "Iyer", "Patel", "Menon", "Rao", "Kumar", "Pillai"];
const SAMPLE_CITIES = ["Chennai", "Coimbatore", "Madurai", "Bengaluru", "Hyderabad", "Kochi", "Pune", "Mumbai", "Salem"];

/** Deterministic, clearly-fake filler for a blank level — same level always renders the same sample. */
function sampleRow(level: number): LevelChartRow {
  const name = `${SAMPLE_FIRST_NAMES[level % SAMPLE_FIRST_NAMES.length]} ${SAMPLE_LAST_NAMES[level % SAMPLE_LAST_NAMES.length]}`;
  const svg = generateInitialsAvatarSvg(name, `sample-level-${level}`);
  return {
    level,
    userId: `sample-${level}`,
    memberId: `SAMPLE${String(level).padStart(3, "0")}`,
    name,
    photoUrl: `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`,
    city: SAMPLE_CITIES[level % SAMPLE_CITIES.length]!,
    mobile: `9${String(800000000 + level * 11111111).padStart(9, "0")}`,
    silverPoints: 0,
    bonusPoints: 0,
    totalBonusPoints: 0,
  };
}

export function LevelChartTable({ rows }: { rows: (LevelChartRow | null)[] }) {
  // Level 1 (most senior ancestor) at the top, down to level 9 (the person
  // who just registered) at the bottom.
  const ordered = [...rows].sort((a, b) => (a?.level ?? 0) - (b?.level ?? 0));

  return (
    <div className="overflow-hidden rounded-2xl border border-navy-100 bg-white shadow-premium">
      <div className="h-1.5 w-full bg-gradient-to-r from-navy-800 to-indigo-600" />
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-navy-50 text-left text-navy-500">
            <tr>
              <th className="px-4 py-3 font-medium">Level</th>
              <th className="px-4 py-3 font-medium">Photo</th>
              <th className="px-4 py-3 font-medium">ID Number</th>
              <th className="px-4 py-3 font-medium">Name</th>
              <th className="px-4 py-3 text-right font-medium">Silver Points</th>
              <th className="px-4 py-3 text-right font-medium">Bonus Points</th>
              <th className="px-4 py-3 text-right font-medium" title="Bonus Points summed across the member's account and all their re-entry registrations">
                Total Bonus Points
              </th>
              <th className="px-4 py-3 font-medium">City</th>
              <th className="px-4 py-3 font-medium">Mobile</th>
            </tr>
          </thead>
          <tbody>
            {ordered.map((real, i) => {
              const level = real?.level ?? i + 1;
              const row = real ?? sampleRow(level);
              const isSample = !real;
              return (
                <tr key={level} className="border-t border-navy-100">
                  <td className="px-4 py-2.5">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-navy-100 text-xs font-semibold text-navy-700">
                      {level}
                    </span>
                  </td>
                  <td className="px-4 py-2.5">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={row.photoUrl ?? DEFAULT_AVATAR}
                      alt=""
                      className={`h-9 w-9 rounded-full border border-navy-100 object-cover ${isSample ? "opacity-60" : ""}`}
                    />
                  </td>
                  <td className={`px-4 py-2.5 font-mono text-xs ${isSample ? "italic text-navy-400" : "text-navy-700"}`}>
                    {row.memberId}
                  </td>
                  <td className={`px-4 py-2.5 font-medium ${isSample ? "italic text-navy-400" : "text-navy-900"}`}>
                    <span className="flex items-center gap-2">
                      {row.name}
                      {isSample && (
                        <span className="rounded-full bg-navy-100 px-1.5 py-0.5 text-[9px] font-semibold not-italic uppercase tracking-wide text-navy-500">
                          Sample
                        </span>
                      )}
                    </span>
                  </td>
                  {/* Sample rows are placeholders, so they get no point figures. */}
                  <td className={`px-4 py-2.5 text-right tabular-nums ${isSample ? "text-navy-300" : "font-semibold text-slate-600"}`}>
                    {isSample ? "—" : row.silverPoints.toLocaleString("en-IN")}
                  </td>
                  <td className={`px-4 py-2.5 text-right tabular-nums ${isSample ? "text-navy-300" : "font-semibold text-amber-700"}`}>
                    {isSample ? "—" : row.bonusPoints.toLocaleString("en-IN")}
                  </td>
                  {/* Bonus points summed over the member's account and its re-entry registrations. */}
                  <td className={`px-4 py-2.5 text-right tabular-nums ${isSample ? "text-navy-300" : "font-bold text-indigo-700"}`}>
                    {isSample ? "—" : row.totalBonusPoints.toLocaleString("en-IN")}
                  </td>
                  <td className={`px-4 py-2.5 ${isSample ? "italic text-navy-400" : "text-navy-700"}`}>{row.city}</td>
                  <td className={`px-4 py-2.5 ${isSample ? "italic text-navy-400" : "text-navy-700"}`}>
                    {row.mobile ?? (
                      <span className="rounded-full bg-navy-50 px-2 py-0.5 text-xs italic text-navy-400" title="This member keeps their mobile number private">
                        Hidden
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="border-t border-navy-100 bg-navy-50/60 px-4 py-2 text-xs text-navy-500">
        Rows marked <span className="font-semibold">Sample</span> are placeholder data, shown where no real
        introducer exists at that level.
      </p>
    </div>
  );
}
