import { createHash, randomInt } from "crypto";
import { prisma } from "@/lib/prisma";
import { getSettingStrings } from "@/lib/settings";
import { isEmailConfigured, sendMail } from "@/lib/mailer";
import type { WithdrawalChargeSettings } from "@/lib/withdrawal-calc";

export const WITHDRAWAL_SETTING_KEYS = ["withdrawal_charge_percent", "withdrawal_charge_flat_inr", "tds_rate_percent"] as const;

const num = (v: string | null) => {
  const n = Number(v);
  return v && Number.isFinite(n) && n > 0 ? n : 0;
};

/** Charges and TDS the admin set (blank = 0). */
export async function getWithdrawalChargeSettings(): Promise<WithdrawalChargeSettings> {
  const s = await getSettingStrings(WITHDRAWAL_SETTING_KEYS);
  return {
    chargePercent: num(s.withdrawal_charge_percent),
    chargeFlatInr: num(s.withdrawal_charge_flat_inr),
    tdsPercent: num(s.tds_rate_percent),
  };
}

// ---------------------------------------------------------------------------
// OTP: a 6-digit code emailed to the member, valid for 10 minutes, one use,
// at most 5 wrong tries, and at most one new code per minute.
// ---------------------------------------------------------------------------

const OTP_TTL_MS = 10 * 60 * 1000;
const OTP_RESEND_MS = 60 * 1000;
const OTP_MAX_ATTEMPTS = 5;

const hashOtp = (userId: string, code: string) => createHash("sha256").update(`${userId}:${code}`).digest("hex");

export type SendOtpResult =
  | { ok: true; sentTo: string; devCode?: string }
  | { ok: false; error: string };

export async function createAndSendWithdrawalOtp(user: { id: string; email: string; name: string }): Promise<SendOtpResult> {
  const recent = await prisma.withdrawalOtp.findFirst({
    where: { userId: user.id, createdAt: { gt: new Date(Date.now() - OTP_RESEND_MS) } },
  });
  if (recent) return { ok: false, error: "An OTP was just sent. Please wait a minute before asking for a new one." };

  const emailReady = isEmailConfigured();
  const isProduction = process.env.NODE_ENV === "production";
  if (!emailReady && isProduction) {
    return { ok: false, error: "OTP delivery is not set up yet. Please contact support." };
  }

  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  // A new code replaces any earlier unused one.
  await prisma.withdrawalOtp.updateMany({ where: { userId: user.id, consumedAt: null }, data: { consumedAt: new Date() } });
  await prisma.withdrawalOtp.create({
    data: { userId: user.id, codeHash: hashOtp(user.id, code), expiresAt: new Date(Date.now() + OTP_TTL_MS) },
  });

  await sendMail({
    to: user.email,
    subject: "Your withdrawal OTP",
    text: `Hi ${user.name},\n\nYour OTP to confirm your withdrawal request is ${code}. It is valid for 10 minutes.\n\nIf you did not ask for this, do not share it and contact support.`,
    html: `<p>Hi ${user.name},</p><p>Your OTP to confirm your withdrawal request is <strong style="font-size:18px;letter-spacing:2px">${code}</strong>. It is valid for 10 minutes.</p><p>If you did not ask for this, do not share it and contact support.</p>`,
  });

  const masked = user.email.replace(/^(.{2})[^@]*(@.*)$/, "$1•••$2");
  // Local development without SMTP: hand the code back so the flow can be tested.
  return emailReady ? { ok: true, sentTo: masked } : { ok: true, sentTo: masked, devCode: code };
}

/** Checks the member's latest OTP. On success the code is used up (and can't be reused). */
export async function verifyWithdrawalOtp(userId: string, code: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const otp = await prisma.withdrawalOtp.findFirst({
    where: { userId, consumedAt: null },
    orderBy: { createdAt: "desc" },
  });
  if (!otp) return { ok: false, error: "Ask for an OTP first." };
  if (otp.expiresAt < new Date()) return { ok: false, error: "This OTP has expired. Ask for a new one." };
  if (otp.attempts >= OTP_MAX_ATTEMPTS) return { ok: false, error: "Too many wrong attempts. Ask for a new OTP." };

  if (otp.codeHash !== hashOtp(userId, code.trim())) {
    await prisma.withdrawalOtp.update({ where: { id: otp.id }, data: { attempts: { increment: 1 } } });
    const left = OTP_MAX_ATTEMPTS - otp.attempts - 1;
    return { ok: false, error: left > 0 ? `Wrong OTP. ${left} attempt(s) left.` : "Wrong OTP. Ask for a new one." };
  }

  // Atomic: only one request can use this code.
  const used = await prisma.withdrawalOtp.updateMany({ where: { id: otp.id, consumedAt: null }, data: { consumedAt: new Date() } });
  if (used.count === 0) return { ok: false, error: "This OTP was already used. Ask for a new one." };
  return { ok: true };
}
