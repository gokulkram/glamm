/**
 * Member-facing description of every way points are earned, keyed by the
 * reward-rule code the earning code checks. Point values come from each rule's
 * live config at render time, so this page never drifts from what is actually
 * credited. Keep these descriptions in sync with src/lib/points/*.ts and
 * src/app/actions/payments.ts.
 */

/** TOTAL_BONUS isn't earned directly: it adds up Bonus Points across all of a member's accounts (lib/points/total-bonus). */
export type PointType = "SILVER" | "GOLDEN" | "BONUS" | "TOTAL_BONUS";

export const POINT_TYPES: { type: PointType; name: string; summary: string; earnedFrom: string }[] = [
  {
    type: "SILVER",
    name: "Silver Points",
    summary: "Recognition points for growing your own network.",
    earnedFrom: "New registrations in your direct slots and in your 9-tier group during your 50-day journey.",
  },
  {
    type: "GOLDEN",
    name: "Golden Points",
    summary: "Higher-level recognition for deep network completion. Each carries a nominal value but is not cash.",
    earnedFrom: "Completed sets of 3 registrations in row 9 below your entry.",
  },
  {
    type: "BONUS",
    name: "Bonus Points",
    summary: "Points for completing your profile, paying online, and community activity. Shown here for your main account.",
    earnedFrom: "Bank details, payments, blood donation, and your 9-tier journey.",
  },
  {
    type: "TOTAL_BONUS",
    name: "Total Bonus Points",
    summary:
      "If you hold accounts under multiple registrations (re-entry), your Total Bonus Points is the sum of the Bonus Points earned in each account: your main account plus every re-entry registration.",
    earnedFrom:
      "Not earned on its own — it adds up your main account's Bonus Points and the Bonus Points each re-entry registration earns from its own legs.",
  },
];

type Config = Record<string, unknown> | null;
const num = (c: Config, key: string, fallback: number) => {
  const v = c?.[key];
  return typeof v === "number" ? v : fallback;
};

export type PointTerm = {
  /** Reward-rule code, or null for a rule that is always on. */
  ruleCode: string | null;
  type: PointType;
  howToEarn: string;
  points: (config: Config) => string;
  conditions: (config: Config) => string;
  /** Where in the app the member does this. */
  action?: { label: string; href: string };
};

export const POINT_TERMS: PointTerm[] = [
  // ---- Silver ----
  {
    ruleCode: "SILVER_DIRECT_REGISTRATION",
    type: "SILVER",
    howToEarn: "A new member registers into one of your 3 direct slots.",
    points: (c) => `${num(c, "pointsPerDirectRegistration", 1)} per registration`,
    conditions: () => "Only your own 3 direct slots count — not spillover placements further down your tree.",
    action: { label: "Share referral link", href: "/dashboard/referrals" },
  },
  {
    ruleCode: "SILVER_DIRECT_REGISTRATION",
    type: "SILVER",
    howToEarn: "All 3 of your direct slots are filled.",
    points: (c) => `${num(c, "completionBonusPoints", 3)} bonus + ${num(c, "completionStars", 1)} star`,
    conditions: () => "One time only, when the 3rd direct slot fills.",
  },
  {
    ruleCode: "SILVER_NINE_TIER_JOURNEY",
    type: "SILVER",
    howToEarn: 'Each new registration ("post") anywhere in your 9-tier group.',
    points: (c) => `${num(c, "pointsPerRegistration", 1)} per registration`,
    conditions: (c) =>
      `Counts registrations up to ${num(c, "maxTierDepth", 9)} levels below you, only within ${num(c, "journeyDays", 50)} days of your own registration date.`,
  },
  // ---- Golden ----
  {
    ruleCode: "GOLDEN_ROW_COMPLETION",
    type: "GOLDEN",
    howToEarn: `A set of registrations is completed in a deep row below your entry.`,
    points: (c) => `1 per completed set (nominal ₹${num(c, "nominalAmountInr", 100)})`,
    conditions: (c) =>
      `Every set of ${num(c, "positionsPerPoint", 3)} positions completed in row ${num(c, "row", 9)} below you earns 1 point. Not cash and not paid out.`,
  },
  // ---- Bonus ----
  {
    ruleCode: "BONUS_BANK_DETAILS_COMPLETE",
    type: "BONUS",
    howToEarn: "Fill in all your bank details on My Profile.",
    points: (c) => `${num(c, "points", 5)} one time`,
    conditions: () => "All 5 fields needed: account holder name, bank name, account number, IFSC and branch. Given once only.",
    action: { label: "Open My Profile", href: "/dashboard/profile" },
  },
  {
    ruleCode: "BONUS_REGISTRATION_PAYMENT",
    type: "BONUS",
    howToEarn: "Pay for your registration order.",
    points: (c) => `${num(c, "points", 3)} per paid registration`,
    conditions: () => "Credited to the account the order belongs to, once the payment is confirmed.",
  },
  {
    ruleCode: "BONUS_ONLINE_PAYMENT",
    type: "BONUS",
    howToEarn: "Pay online for a product purchase.",
    points: (c) => `${num(c, "points", 3)} per paid order`,
    conditions: () => "Product orders only (not registrations), once per order when the payment is confirmed.",
    action: { label: "Browse products", href: "/dashboard/products" },
  },
  {
    ruleCode: null,
    type: "BONUS",
    howToEarn: "Pay by UPI scan-to-pay and have the admin verify it.",
    points: () => "3 per verified payment",
    conditions: () => "Given when the admin verifies your UPI payment. Always credited to the order's own account.",
  },
  {
    ruleCode: "BONUS_BLOOD_DONOR_OPT_IN",
    type: "BONUS",
    howToEarn: "Mark yourself as available to donate blood.",
    points: (c) => `${num(c, "points", 5)} one time`,
    conditions: () => "At registration or later from Blood Bank. Given once, even if you turn it off and on again.",
    action: { label: "Open Blood Bank", href: "/dashboard/blood-bank" },
  },
  {
    ruleCode: "BONUS_BLOOD_DONATION",
    type: "BONUS",
    howToEarn: "Donate blood to a member who requested it.",
    points: (c) => `${num(c, "points", 5)} per donation`,
    conditions: () => "Given when the requesting member marks your donation as completed.",
  },
  {
    ruleCode: "BONUS_NINE_TIER_JOURNEY",
    type: "BONUS",
    howToEarn: 'Each new registration ("post") anywhere in your 9-tier group.',
    points: (c) => `${num(c, "pointsPerRegistration", 1)} per registration`,
    conditions: (c) =>
      `Same as the Silver 9-tier journey: up to ${num(c, "maxTierDepth", 9)} levels below you, within ${num(c, "journeyDays", 50)} days of your registration.`,
  },
  {
    ruleCode: "BONUS_NINE_TIER_JOURNEY",
    type: "BONUS",
    howToEarn: 'Each paid Re-Registration ("post") in the legs of one of your re-entry registrations.',
    points: (c) => `${num(c, "pointsPerRegistration", 1)} per registration`,
    conditions: (c) =>
      `Each re-entry registration is its own account: it earns for paid re-entries up to ${num(c, "maxTierDepth", 9)} levels below it, within ${num(c, "journeyDays", 50)} days of that re-entry's own registration. Not from your own re-entries placed under each other. Counts toward your Total Bonus Points.`,
    action: { label: "Re-Registration", href: "/dashboard/register/re-registration" },
  },
];
