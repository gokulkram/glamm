import { prisma } from "@/lib/prisma";

/** Logs a visit to the referral landing page, regardless of whether the code turns out to be valid. */
export async function recordReferralLinkVisit(rawCode: string) {
  const refCode = rawCode.trim().toUpperCase();
  if (!refCode) return;
  await prisma.referralLinkVisit.create({ data: { refCode } });
}

/** Logs a referral signup rejected because the email or mobile already belongs to another account. */
export async function recordDuplicateReferralAttempt(rawCode: string, email: string, mobile: string) {
  const refCode = rawCode.trim().toUpperCase();
  await prisma.duplicateReferralAttempt.create({ data: { refCode, attemptedEmail: email, attemptedMobile: mobile } });
}
