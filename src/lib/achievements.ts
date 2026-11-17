export type AchievementAccent = "blue" | "teal" | "pink" | "amber" | "purple";
export type Achievement = { label: string; description: string; unlocked: boolean; accent: AchievementAccent };

export const ACHIEVEMENT_ACCENTS: Record<AchievementAccent, { border: string; bg: string; icon: string }> = {
  blue: { border: "border-blue-200", bg: "bg-blue-50/60", icon: "bg-blue-100 text-blue-600" },
  teal: { border: "border-teal-200", bg: "bg-teal-50/60", icon: "bg-teal-100 text-teal-600" },
  pink: { border: "border-pink-200", bg: "bg-pink-50/60", icon: "bg-pink-100 text-pink-600" },
  amber: { border: "border-amber-200", bg: "bg-amber-50/60", icon: "bg-amber-100 text-amber-600" },
  purple: { border: "border-purple-200", bg: "bg-purple-50/60", icon: "bg-purple-100 text-purple-600" },
};

/**
 * Non-monetary recognition badges only — never tied to a reward, payout, or
 * promise of income. Shared between a member's own Home dashboard and the
 * admin Achievers report so the rules are defined in exactly one place.
 */
export function buildAchievements(opts: {
  directReferralCount: number;
  level: number | null;
  totalPoints: number;
}): Achievement[] {
  return [
    {
      label: "Getting Started",
      description: "Completed registration",
      unlocked: true,
      accent: "blue",
    },
    {
      label: "Team Builder",
      description: "Placed your first direct team member",
      unlocked: opts.directReferralCount >= 1,
      accent: "teal",
    },
    {
      label: "Full House",
      description: "Filled all 3 direct team slots",
      unlocked: opts.directReferralCount >= 3,
      accent: "pink",
    },
    {
      label: "Deep Roots",
      description: "Reached level 5 in the tree",
      unlocked: (opts.level ?? 0) >= 5,
      accent: "purple",
    },
    {
      label: "Point Earner",
      description: "Earned your first points",
      unlocked: opts.totalPoints > 0,
      accent: "amber",
    },
  ];
}
