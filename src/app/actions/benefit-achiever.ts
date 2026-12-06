"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logAdminAction } from "@/lib/admin/audit";
import {
  STAR_TIERS,
  JOURNEY_PRIZES,
  PAYOUT_KIND,
  GOLDEN_POINT_VALUE_INR,
  GOLDEN_PAYOUT_THRESHOLD_INR,
  highestStarTier,
  getJourneyResult,
  inr,
} from "@/lib/benefit-achiever";

type Result = { ok: boolean; error?: string };

async function requireAdmin() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/benefit-achiever");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");
  return session;
}

const detailsSchema = z.object({
  transactionRef: z.string().trim().max(100).optional().transform((v) => v || null),
  paidAt: z
    .string()
    .optional()
    .transform((v) => (v ? new Date(v) : new Date()))
    .refine((d) => !Number.isNaN(d.getTime()) && d.getTime() <= Date.now() + 60_000, "Enter a valid date, not in the future."),
  note: z.string().trim().max(500).optional().transform((v) => v || null),
});

async function approvedTotals(userId: string) {
  const [s, b, g] = await Promise.all([
    prisma.silverPointLedger.aggregate({ where: { userId, status: "APPROVED" }, _sum: { points: true } }),
    prisma.bonusPointLedger.aggregate({ where: { userId, status: "APPROVED" }, _sum: { points: true } }),
    prisma.goldenPointLedger.aggregate({ where: { userId, status: "APPROVED" }, _sum: { points: true } }),
  ]);
  return { silver: s._sum.points ?? 0, bonus: b._sum.points ?? 0, golden: g._sum.points ?? 0 };
}

function refresh() {
  revalidatePath("/admin/benefit-achiever");
}

/** Records that a star-tier gift was handed to the member. One per member per tier. */
export async function recordTierGift(userId: string, tier: number, formData: FormData): Promise<Result> {
  const session = await requireAdmin();
  const t = STAR_TIERS.find((x) => x.tier === tier);
  if (!t) return { ok: false, error: "Unknown tier." };
  const details = detailsSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!details.success) return { ok: false, error: details.error.issues[0]?.message ?? "Invalid details." };

  const totals = await approvedTotals(userId);
  const reached = highestStarTier(totals.silver, totals.bonus);
  if (!reached || reached.tier < tier) return { ok: false, error: "This member hasn't reached that tier." };

  const existing = await prisma.benefitPayout.findFirst({ where: { userId, kind: PAYOUT_KIND.TIER_GIFT, tier } });
  if (existing) return { ok: false, error: "This gift was already recorded." };

  await prisma.benefitPayout.create({
    data: {
      userId,
      kind: PAYOUT_KIND.TIER_GIFT,
      tier,
      amountInr: t.giftInr,
      description: `${t.stars} Star gift (${inr(t.giftInr)})`,
      ...details.data,
      recordedById: session.user.id,
    },
  });
  await prisma.notification.create({
    data: { userId, title: `${t.stars} Star gift`, message: `Your ${t.stars} Star gift of ${inr(t.giftInr)} has been given.`, link: "/dashboard/gift" },
  });
  await logAdminAction({ actorId: session.user.id, action: "RECORD_TIER_GIFT", targetType: "User", targetId: userId, metadata: { tier, amountInr: t.giftInr } });
  refresh();
  return { ok: true };
}

/** Records a Golden Points payment. Allowed once the unpaid value is above the threshold; can't exceed it. */
export async function recordGoldenPayout(userId: string, formData: FormData): Promise<Result> {
  const session = await requireAdmin();
  const details = detailsSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!details.success) return { ok: false, error: details.error.issues[0]?.message ?? "Invalid details." };
  const amount = Number(formData.get("amountInr"));
  if (!Number.isFinite(amount) || amount <= 0) return { ok: false, error: "Enter the amount paid." };
  if (!details.data.transactionRef) return { ok: false, error: "Enter the transaction ID / reference." };

  const totals = await approvedTotals(userId);
  const paid = await prisma.benefitPayout.aggregate({ where: { userId, kind: PAYOUT_KIND.GOLDEN }, _sum: { amountInr: true } });
  const unpaid = totals.golden * GOLDEN_POINT_VALUE_INR - Number(paid._sum.amountInr ?? 0);
  if (unpaid <= GOLDEN_PAYOUT_THRESHOLD_INR) {
    return { ok: false, error: `Payment opens once the unpaid value is above ${inr(GOLDEN_PAYOUT_THRESHOLD_INR)}.` };
  }
  if (amount > unpaid) return { ok: false, error: `That's more than the unpaid value (${inr(unpaid)}).` };

  await prisma.benefitPayout.create({
    data: {
      userId,
      kind: PAYOUT_KIND.GOLDEN,
      amountInr: amount,
      description: `Golden Points payment (${inr(amount)})`,
      ...details.data,
      recordedById: session.user.id,
    },
  });
  await prisma.notification.create({
    data: { userId, title: "Golden Points payment", message: `A Golden Points payment of ${inr(amount)} has been made to you.`, link: "/dashboard/my-award" },
  });
  await logAdminAction({ actorId: session.user.id, action: "RECORD_GOLDEN_PAYOUT", targetType: "User", targetId: userId, metadata: { amountInr: amount } });
  refresh();
  return { ok: true };
}

/** Records that the 50-day journey prize was handed over. One per member. */
export async function recordJourneyPrize(userId: string, formData: FormData): Promise<Result> {
  const session = await requireAdmin();
  const details = detailsSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!details.success) return { ok: false, error: details.error.issues[0]?.message ?? "Invalid details." };

  const result = await getJourneyResult(userId);
  if (!result?.ended) return { ok: false, error: "This member's 50-day journey hasn't ended yet." };
  if (!result.prize) return { ok: false, error: "This member didn't qualify for a prize." };
  const existing = await prisma.benefitPayout.findFirst({ where: { userId, kind: PAYOUT_KIND.JOURNEY } });
  if (existing) return { ok: false, error: "The prize was already recorded." };

  const p = JOURNEY_PRIZES.find((x) => x.stage === result.prize!.stage)!;
  await prisma.benefitPayout.create({
    data: {
      userId,
      kind: PAYOUT_KIND.JOURNEY,
      tier: p.stage,
      amountInr: p.valueInr,
      description: `50-day prize: ${p.prize} (${inr(p.valueInr)})`,
      ...details.data,
      recordedById: session.user.id,
    },
  });
  await prisma.notification.create({
    data: { userId, title: "50-day journey prize", message: `Your 50-day journey prize (${p.prize}) has been handed over.`, link: "/dashboard/gift" },
  });
  await logAdminAction({ actorId: session.user.id, action: "RECORD_JOURNEY_PRIZE", targetType: "User", targetId: userId, metadata: { stage: p.stage } });
  refresh();
  return { ok: true };
}
