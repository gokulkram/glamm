"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logAdminAction } from "@/lib/admin/audit";
import { getWalletBalances } from "@/lib/wallet";
import { calculateWithdrawal } from "@/lib/withdrawal-calc";
import { upsertWithdrawalBank, syncWithdrawalBankToProfile } from "@/lib/bank-details";
import { grantBankDetailsBonusPoints } from "@/lib/points/bonus-rules";
import {
  createAndSendWithdrawalOtp,
  getWithdrawalChargeSettings,
  verifyWithdrawalOtp,
  type SendOtpResult,
} from "@/lib/withdrawals";

async function requireAdminSession() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/withdrawal-management");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");
  return session;
}

// Same rules as the Profile page's bank details, since the two are kept in sync.
const bankAccountSchema = z.object({
  accountHolder: z.string().trim().min(2, "Enter the account holder name.").max(100),
  accountNumber: z.string().trim().regex(/^\d{9,18}$/, "Enter a valid bank account number (9–18 digits)."),
  ifscCode: z
    .string()
    .trim()
    .regex(/^[A-Za-z]{4}0[A-Za-z0-9]{6}$/, "Enter a valid 11-character IFSC code.")
    .transform((v) => v.toUpperCase()),
  bankName: z.string().trim().min(2, "Enter the bank name.").max(100),
});

export async function saveBankAccountDetail(
  formData: FormData,
): Promise<{ ok: boolean; error?: string }> {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/dashboard/withdrawals");

  const parsed = bankAccountSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid bank details." };
  }

  // Changing the account (number / IFSC / holder) resets verification — an admin
  // must re-check it before any withdrawal can be marked paid. The profile's
  // bank details are updated to match.
  await upsertWithdrawalBank(session.user.id, parsed.data);
  await syncWithdrawalBankToProfile(session.user.id, parsed.data);
  await grantBankDetailsBonusPoints(session.user.id);

  revalidatePath("/dashboard/withdrawals");
  revalidatePath("/dashboard/profile");
  return { ok: true };
}

/** Member: email a 6-digit OTP to confirm a withdrawal request. */
export async function sendWithdrawalOtp(): Promise<SendOtpResult> {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/dashboard/withdrawals");
  const user = await prisma.user.findUnique({ where: { id: session.user.id }, select: { id: true, email: true, name: true } });
  if (!user) return { ok: false, error: "Account not found." };
  return createAndSendWithdrawalOtp(user);
}

const withdrawalRequestSchema = z.object({
  amountInr: z.coerce.number().positive("Enter the withdrawal amount.").max(1_000_000),
  upiId: z
    .string()
    .trim()
    .max(100)
    .regex(/^[\w.-]{2,}@[a-zA-Z][\w.-]*$/, "Enter a valid UPI ID, e.g. name@bank.")
    .optional()
    .or(z.literal("")),
  otp: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit OTP."),
  note: z.string().trim().max(1000).optional().or(z.literal("")),
});

export async function requestWithdrawal(
  formData: FormData,
): Promise<{ ok: boolean; error?: string }> {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/dashboard/withdrawals");

  const bankAccount = await prisma.bankAccountDetail.findUnique({ where: { userId: session.user.id } });
  if (!bankAccount) {
    return { ok: false, error: "Add your bank account details before requesting a withdrawal." };
  }

  const parsed = withdrawalRequestSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Enter a valid amount." };
  }

  const [balances, settings] = await Promise.all([getWalletBalances(session.user.id), getWithdrawalChargeSettings()]);
  const calc = calculateWithdrawal(parsed.data.amountInr, settings);
  if (calc.amount > balances.available) {
    return { ok: false, error: `You can withdraw at most ₹${balances.available.toLocaleString("en-IN")} right now.` };
  }
  if (calc.net <= 0) {
    return { ok: false, error: "After charges and TDS nothing would be paid. Enter a larger amount." };
  }

  // OTP last, so a typo in the amount doesn't use up the code.
  const otp = await verifyWithdrawalOtp(session.user.id, parsed.data.otp);
  if (!otp.ok) return { ok: false, error: otp.error };

  await prisma.withdrawalRequest.create({
    data: {
      userId: session.user.id,
      amountInr: calc.amount,
      chargesInr: calc.charges,
      tdsInr: calc.tds,
      netPayableInr: calc.net,
      upiId: parsed.data.upiId || null,
      bankAccountHolder: bankAccount.accountHolder,
      bankAccountNumber: bankAccount.accountNumber,
      bankIfscCode: bankAccount.ifscCode,
      bankName: bankAccount.bankName,
      otpVerifiedAt: new Date(),
      note: parsed.data.note || null,
      status: "PENDING",
    },
  });

  revalidatePath("/dashboard/withdrawals");
  return { ok: true };
}

/** Member: cancel their own request while it is still pending or under review. */
export async function cancelWithdrawalRequest(requestId: string): Promise<{ ok: boolean; error?: string }> {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/dashboard/withdrawals");

  const done = await prisma.withdrawalRequest.updateMany({
    where: { id: requestId, userId: session.user.id, status: { in: ["PENDING", "UNDER_REVIEW"] } },
    data: { status: "CANCELLED", cancelledAt: new Date() },
  });
  if (done.count === 0) return { ok: false, error: "This request can no longer be cancelled." };
  revalidatePath("/dashboard/withdrawals");
  return { ok: true };
}

/**
 * Admin: move a request along the workflow without a decision —
 * Pending → Under Review, or Approved → Processing (payment started).
 */
export async function advanceWithdrawalStatus(
  requestId: string,
  next: "UNDER_REVIEW" | "PROCESSING",
): Promise<{ ok: boolean; error?: string }> {
  const session = await requireAdminSession();
  const from = next === "UNDER_REVIEW" ? "PENDING" : "APPROVED";

  const done = await prisma.withdrawalRequest.updateMany({ where: { id: requestId, status: from }, data: { status: next } });
  if (done.count === 0) return { ok: false, error: `Only a ${from.toLowerCase()} request can be moved to ${next.replace("_", " ").toLowerCase()}.` };

  await logAdminAction({ actorId: session.user.id, action: `WITHDRAWAL_${next}`, targetType: "WithdrawalRequest", targetId: requestId });
  return { ok: true };
}

export async function decideWithdrawalRequest(
  requestId: string,
  decision: "APPROVED" | "REJECTED",
  note: string,
): Promise<{ ok: boolean; error?: string }> {
  const session = await requireAdminSession();

  const request = await prisma.withdrawalRequest.findUnique({ where: { id: requestId } });
  if (!request) return { ok: false, error: "Withdrawal request not found." };
  // Approve: from Pending / Under Review. Reject: also allowed later, until it is paid.
  const allowed = decision === "APPROVED" ? ["PENDING", "UNDER_REVIEW"] : ["PENDING", "UNDER_REVIEW", "APPROVED", "PROCESSING"];
  if (!allowed.includes(request.status)) {
    return { ok: false, error: `A ${request.status.toLowerCase().replace("_", " ")} request can't be ${decision.toLowerCase()}.` };
  }

  await prisma.withdrawalRequest.update({
    where: { id: requestId },
    data: { status: decision, decisionNote: note || null, decidedById: session.user.id, decidedAt: new Date() },
  });

  await logAdminAction({
    actorId: session.user.id,
    action: `WITHDRAWAL_${decision}`,
    targetType: "WithdrawalRequest",
    targetId: requestId,
    metadata: { note },
  });

  return { ok: true };
}

export async function markWithdrawalPaid(
  requestId: string,
  paymentReference: string,
): Promise<{ ok: boolean; error?: string }> {
  const session = await requireAdminSession();

  const request = await prisma.withdrawalRequest.findUnique({ where: { id: requestId } });
  if (!request) return { ok: false, error: "Withdrawal request not found." };
  if (request.status !== "APPROVED" && request.status !== "PROCESSING") {
    return { ok: false, error: "Only an approved or processing request can be marked as paid." };
  }
  if (!paymentReference.trim()) {
    return { ok: false, error: "Enter a payment reference (e.g. bank transaction/UTR number)." };
  }

  await prisma.withdrawalRequest.update({
    where: { id: requestId },
    data: { status: "PAID", paymentReference: paymentReference.trim(), paidById: session.user.id, paidAt: new Date() },
  });

  await logAdminAction({
    actorId: session.user.id,
    action: "WITHDRAWAL_PAID",
    targetType: "WithdrawalRequest",
    targetId: requestId,
    metadata: { paymentReference: paymentReference.trim() },
  });

  return { ok: true };
}

export async function setBankAccountVerified(
  userId: string,
  verified: boolean,
): Promise<{ ok: boolean; error?: string }> {
  const session = await requireAdminSession();

  const account = await prisma.bankAccountDetail.findUnique({ where: { userId } });
  if (!account) return { ok: false, error: "No bank account on file for this member." };

  await prisma.bankAccountDetail.update({
    where: { userId },
    data: verified
      ? { isVerified: true, verifiedAt: new Date(), verifiedById: session.user.id }
      : { isVerified: false, verifiedAt: null, verifiedById: null },
  });

  await logAdminAction({
    actorId: session.user.id,
    action: verified ? "BANK_ACCOUNT_VERIFIED" : "BANK_ACCOUNT_UNVERIFIED",
    targetType: "BankAccountDetail",
    targetId: account.id,
    metadata: { userId },
  });

  return { ok: true };
}
