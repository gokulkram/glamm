import { prisma } from "@/lib/prisma";

export const BONUS_BANK_DETAILS_RULE_CODE = "BONUS_BANK_DETAILS_COMPLETE";
export const BONUS_ONLINE_PAYMENT_RULE_CODE = "BONUS_ONLINE_PAYMENT";
export const BONUS_REGISTRATION_PAYMENT_RULE_CODE = "BONUS_REGISTRATION_PAYMENT";
export const BONUS_BLOOD_DONATION_RULE_CODE = "BONUS_BLOOD_DONATION";
export const BONUS_BLOOD_DONOR_OPT_IN_RULE_CODE = "BONUS_BLOOD_DONOR_OPT_IN";

function readPoints(config: unknown, fallback: number): number {
  const c = config as { points?: number } | null;
  return c?.points ?? fallback;
}

/**
 * Awards a one-time Bonus Point grant per the BONUS_BANK_DETAILS_COMPLETE
 * reward rule — a no-op unless an admin has enabled it. Fires the first
 * time all 5 bank detail fields are filled in on a member's profile; never
 * fires again for the same member, even if they edit the fields again
 * later (checked via an idempotency lookup on the ledger itself, not a
 * separate flag). Entries are created APPROVED and count toward the balance
 * immediately — by request, there is no separate manual-approval step.
 * Never throws: a reward-bookkeeping failure must never break a profile save.
 */
export async function grantBankDetailsBonusPoints(userId: string): Promise<void> {
  try {
    const rule = await prisma.rewardRule.findUnique({ where: { code: BONUS_BANK_DETAILS_RULE_CODE } });
    if (!rule?.isEnabled) return;

    const profile = await prisma.memberProfile.findUnique({
      where: { userId },
      select: {
        bankAccountHolderName: true,
        bankName: true,
        bankAccountNumber: true,
        bankIfscCode: true,
        bankBranchName: true,
      },
    });
    const bankComplete =
      !!profile?.bankAccountHolderName &&
      !!profile?.bankName &&
      !!profile?.bankAccountNumber &&
      !!profile?.bankIfscCode &&
      !!profile?.bankBranchName;
    if (!bankComplete) return;

    const alreadyGranted = await prisma.bonusPointLedger.findFirst({
      where: { userId, sourceType: "BANK_DETAILS_COMPLETE" },
    });
    if (alreadyGranted) return;

    await prisma.bonusPointLedger.create({
      data: {
        userId,
        points: readPoints(rule.config, 5),
        reason: "Completed your bank details on your profile.",
        sourceType: "BANK_DETAILS_COMPLETE",
        sourceId: userId,
        status: "APPROVED",
      },
    });
  } catch (error) {
    console.error("grantBankDetailsBonusPoints failed:", error);
  }
}

/**
 * Awards Bonus Points per the BONUS_ONLINE_PAYMENT reward rule — a no-op
 * unless an admin has enabled it. Fires once per PRODUCT_PURCHASE order the
 * moment it's marked PAID (not registration orders). Idempotent on the
 * order id, so it's safe even if payment confirmation is ever retried.
 * Entries are created APPROVED and count toward the balance immediately —
 * by request, there is no separate manual-approval step. Never throws: a
 * reward-bookkeeping failure must never break payment handling.
 */
export async function grantOnlinePaymentBonusPoints(orderId: string, userId: string): Promise<void> {
  try {
    const rule = await prisma.rewardRule.findUnique({ where: { code: BONUS_ONLINE_PAYMENT_RULE_CODE } });
    if (!rule?.isEnabled) return;

    const existing = await prisma.bonusPointLedger.findFirst({
      where: { sourceType: "PRODUCT_PURCHASE_PAYMENT", sourceId: orderId },
    });
    if (existing) return;

    await prisma.bonusPointLedger.create({
      data: {
        userId,
        points: readPoints(rule.config, 3),
        reason: "Paid online for a product purchase.",
        sourceType: "PRODUCT_PURCHASE_PAYMENT",
        sourceId: orderId,
        status: "APPROVED",
      },
    });
  } catch (error) {
    console.error("grantOnlinePaymentBonusPoints failed:", error);
  }
}

/**
 * Awards Bonus Points per the BONUS_REGISTRATION_PAYMENT reward rule — a
 * no-op unless an admin has enabled it. Fires once per registration order
 * the moment it's marked PAID. Always credits the order's own owner —
 * never a phone-number lookup, which could be typo'd or point at the wrong
 * account (same rule as the UPI self-reported bonus). Idempotent on the
 * order id, so it's safe even if payment confirmation is ever retried.
 * Entries are created APPROVED and count toward the balance immediately —
 * consistent with the other bonus rules here. Never throws: a
 * reward-bookkeeping failure must never break payment handling.
 */
export async function grantRegistrationPaymentBonusPoints(orderId: string, userId: string): Promise<void> {
  try {
    const rule = await prisma.rewardRule.findUnique({ where: { code: BONUS_REGISTRATION_PAYMENT_RULE_CODE } });
    if (!rule?.isEnabled) return;

    const existing = await prisma.bonusPointLedger.findFirst({
      where: { sourceType: "REGISTRATION_PAYMENT", sourceId: orderId },
    });
    if (existing) return;

    await prisma.bonusPointLedger.create({
      data: {
        userId,
        points: readPoints(rule.config, 3),
        reason: "Paid for your registration.",
        sourceType: "REGISTRATION_PAYMENT",
        sourceId: orderId,
        status: "APPROVED",
      },
    });
  } catch (error) {
    console.error("grantRegistrationPaymentBonusPoints failed:", error);
  }
}

/**
 * Awards Bonus Points per the BONUS_BLOOD_DONATION reward rule — a no-op
 * unless an admin has enabled it. Fires once per BloodDonationResponse the
 * moment the requesting member marks it DONATED (never on OFFERED or
 * ACCEPTED alone). Idempotent on the response id. Entries are created
 * APPROVED and count toward the balance immediately — consistent with the
 * other bonus rules here. Never throws: a reward-bookkeeping failure must
 * never break the Blood Bank flow.
 */
export async function grantBloodDonationBonusPoints(donorId: string, donationResponseId: string): Promise<void> {
  try {
    const rule = await prisma.rewardRule.findUnique({ where: { code: BONUS_BLOOD_DONATION_RULE_CODE } });
    if (!rule?.isEnabled) return;

    const existing = await prisma.bonusPointLedger.findFirst({
      where: { sourceType: "BLOOD_DONATION", sourceId: donationResponseId },
    });
    if (existing) return;

    await prisma.bonusPointLedger.create({
      data: {
        userId: donorId,
        points: readPoints(rule.config, 5),
        reason: "Donated blood to a member in need.",
        sourceType: "BLOOD_DONATION",
        sourceId: donationResponseId,
        status: "APPROVED",
      },
    });
  } catch (error) {
    console.error("grantBloodDonationBonusPoints failed:", error);
  }
}

/**
 * Awards Bonus Points per the BONUS_BLOOD_DONOR_OPT_IN reward rule — a
 * no-op unless an admin has enabled it. Fires the first time a member's
 * profile shows availableToDonateBlood = true — whether that happened at
 * registration (see src/app/actions/registration.ts) or later by toggling
 * it on from the Blood Bank page (see src/app/actions/blood-bank.ts).
 * Idempotent on the ledger itself; never fires twice for the same member,
 * even if they turn it off and on again. Entries are created APPROVED and
 * count toward the balance immediately, consistent with the other bonus
 * rules here. Never throws: a reward-bookkeeping failure must never break
 * registration or the Blood Bank toggle.
 */
export async function grantBloodDonorOptInBonusPoints(userId: string): Promise<void> {
  try {
    const rule = await prisma.rewardRule.findUnique({ where: { code: BONUS_BLOOD_DONOR_OPT_IN_RULE_CODE } });
    if (!rule?.isEnabled) return;

    const profile = await prisma.memberProfile.findUnique({
      where: { userId },
      select: { availableToDonateBlood: true },
    });
    if (!profile?.availableToDonateBlood) return;

    const alreadyGranted = await prisma.bonusPointLedger.findFirst({
      where: { userId, sourceType: "BLOOD_DONOR_OPT_IN" },
    });
    if (alreadyGranted) return;

    await prisma.bonusPointLedger.create({
      data: {
        userId,
        points: readPoints(rule.config, 5),
        reason: "Opted in as an available blood donor.",
        sourceType: "BLOOD_DONOR_OPT_IN",
        sourceId: userId,
        status: "APPROVED",
      },
    });
  } catch (error) {
    console.error("grantBloodDonorOptInBonusPoints failed:", error);
  }
}
