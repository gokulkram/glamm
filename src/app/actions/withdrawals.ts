"use server";

import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logAdminAction } from "@/lib/admin/audit";

async function requireAdminSession() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/withdrawal-management");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");
  return session;
}

const bankAccountSchema = z.object({
  accountHolder: z.string().trim().min(2).max(200),
  accountNumber: z.string().trim().min(6).max(30),
  ifscCode: z.string().trim().min(5).max(15),
  bankName: z.string().trim().min(2).max(200),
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

  // Changing bank details on file always resets verification — an admin
  // must re-check the account before any withdrawal can be marked paid.
  await prisma.bankAccountDetail.upsert({
    where: { userId: session.user.id },
    update: { ...parsed.data, isVerified: false, verifiedAt: null, verifiedById: null },
    create: { userId: session.user.id, ...parsed.data },
  });

  return { ok: true };
}

const withdrawalRequestSchema = z.object({
  amountInr: z.coerce.number().positive().max(1_000_000),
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

  await prisma.withdrawalRequest.create({
    data: {
      userId: session.user.id,
      amountInr: parsed.data.amountInr,
      note: parsed.data.note || null,
      status: "PENDING",
    },
  });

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
  if (request.status !== "PENDING") {
    return { ok: false, error: "Only a pending request can be approved or rejected." };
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
  if (request.status !== "APPROVED") {
    return { ok: false, error: "Only an approved request can be marked as paid." };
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
