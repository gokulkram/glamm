import { Coins, Gem, Sparkles, Star, Layers } from "lucide-react";
import { LegFormCard, type LegSlot } from "@/components/tree/leg-form-card";

const DEFAULT_AVATAR = "/avatars/default-avatar.svg";

export type MemberSummaryStats = {
  name: string;
  memberId: string;
  photoUrl: string | null;
  silverPoints: number;
  silverPendingPoints: number;
  bonusPoints: number;
  /** Bonus Points summed across the member's account and all re-entry registrations (lib/points/total-bonus). */
  totalBonusPoints: number;
  goldenPoints: number;
  starLabel: string;
  levelLabel: string;
};

export function MemberSummaryCard({
  title,
  stats,
  legSlots,
  registerHrefBase,
  legColumns = 3,
  viewerUserId,
}: {
  title: string;
  stats: MemberSummaryStats;
  legSlots?: LegSlot[];
  registerHrefBase?: string;
  /** Leg-slot grid columns — use 1 when this card sits in a narrow column (its Register/Share buttons need room). */
  legColumns?: 1 | 3;
  viewerUserId?: string;
}) {
  const totalPoints = stats.silverPoints + stats.totalBonusPoints + stats.goldenPoints;

  return (
    <div className="rounded-2xl border border-navy-100 bg-white p-5 shadow-sm">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-navy-500">{title}</h2>

      <div className="mt-3 flex items-center gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={stats.photoUrl ?? DEFAULT_AVATAR}
          alt=""
          className="h-14 w-14 rounded-full border border-navy-100 object-cover"
        />
        <div>
          <p className="text-base font-semibold text-navy-900">{stats.name}</p>
          <p className="font-mono text-xs text-navy-500">{stats.memberId}</p>
        </div>
      </div>

      {legSlots && registerHrefBase && (
        <div className="mt-4">
          <p className="text-xs font-medium uppercase tracking-wide text-navy-500">Your 3 referral links</p>
          {legSlots.every((slot) => slot.filled) ? (
            <div className="mt-2 rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-xs font-medium text-green-800">
              🎉 Level 1 completed — all 3 direct slots are filled!
            </div>
          ) : (
            <div className={`mt-2 grid gap-2 ${legColumns === 1 ? "grid-cols-1" : "grid-cols-3"}`}>
              {legSlots.map((slot) => (
                <LegFormCard
                  key={slot.position}
                  slot={slot}
                  registerHref={registerHrefBase}
                  shareLink={registerHrefBase}
                  viewerUserId={viewerUserId}
                />
              ))}
            </div>
          )}
        </div>
      )}

      <div className="mt-4 grid grid-cols-3 gap-2">
        <PointChip
          icon={Coins}
          label="Silver"
          value={stats.silverPoints}
          pending={stats.silverPendingPoints}
          accent="bg-slate-100 text-slate-600"
        />
        <PointChip icon={Sparkles} label="Bonus" value={stats.bonusPoints} accent="bg-amber-100 text-amber-600" />
        <PointChip icon={Gem} label="Golden" value={stats.goldenPoints} accent="bg-yellow-100 text-yellow-700" />
      </div>

      <div className="mt-3 rounded-lg border border-navy-100 bg-navy-50 px-3 py-2 text-sm text-navy-700">
        <span className="font-medium text-navy-900">{totalPoints}</span> total accumulative points
      </div>

      <div
        className="mt-2 rounded-lg border border-amber-100 bg-amber-50/60 px-3 py-2 text-sm text-navy-700"
        title="Bonus Points summed across your account and every re-entry registration you hold."
      >
        <span className="font-medium text-navy-900">{stats.totalBonusPoints}</span> Accumulated Bonus Points
      </div>

      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
        <div className="flex items-center gap-2 rounded-lg border border-navy-100 p-2.5 text-xs text-navy-700">
          <Star size={15} className="shrink-0 text-amber-500" />
          <span>
            <span className="block font-medium text-navy-900">{stats.starLabel}</span>
            Current star position
          </span>
        </div>
        <div className="flex items-center gap-2 rounded-lg border border-navy-100 p-2.5 text-xs text-navy-700">
          <Layers size={15} className="shrink-0 text-indigo-500" />
          <span>
            <span className="block font-medium text-navy-900">{stats.levelLabel}</span>
            Level completion status
          </span>
        </div>
      </div>
    </div>
  );
}

function PointChip({
  icon: Icon,
  label,
  value,
  accent,
  pending,
}: {
  icon: typeof Coins;
  label: string;
  value: number;
  accent: string;
  pending?: number;
}) {
  return (
    <div className="flex flex-col items-center rounded-lg border border-navy-100 py-2 text-center">
      <span className={`flex h-7 w-7 items-center justify-center rounded-full ${accent}`}>
        <Icon size={14} />
      </span>
      <span className="mt-1 text-sm font-semibold text-navy-900">{value}</span>
      <span className="text-[10px] uppercase tracking-wide text-navy-500">{label}</span>
      {!!pending && (
        <span className="mt-0.5 rounded-full bg-indigo-50 px-1.5 py-0.5 text-[9px] font-medium text-indigo-600">
          +{pending} pending
        </span>
      )}
    </div>
  );
}
