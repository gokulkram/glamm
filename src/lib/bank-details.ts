import { prisma } from "@/lib/prisma";

/**
 * A member's bank details live in two places: the Profile page (MemberProfile
 * bank fields) and the bank account used for withdrawals (BankAccountDetail,
 * which the admin verifies). These helpers keep the two the same, so the
 * member only has to enter them once.
 */

export type BankFields = { accountHolder: string; accountNumber: string; ifscCode: string; bankName: string };

const clean = (v: string | null | undefined) => (v ?? "").trim();

/** The profile's bank details, if all four withdrawal fields are filled in. */
export async function getProfileBank(userId: string): Promise<BankFields | null> {
  const p = await prisma.memberProfile.findUnique({
    where: { userId },
    select: { bankAccountHolderName: true, bankAccountNumber: true, bankIfscCode: true, bankName: true },
  });
  const bank = {
    accountHolder: clean(p?.bankAccountHolderName),
    accountNumber: clean(p?.bankAccountNumber),
    ifscCode: clean(p?.bankIfscCode).toUpperCase(),
    bankName: clean(p?.bankName),
  };
  return bank.accountHolder && bank.accountNumber && bank.ifscCode && bank.bankName ? bank : null;
}

const sameAccount = (a: BankFields, b: BankFields) =>
  a.accountNumber === b.accountNumber && a.ifscCode.toUpperCase() === b.ifscCode.toUpperCase() && a.accountHolder === b.accountHolder;

/**
 * Saves the withdrawal bank account. Admin verification is reset only when the
 * account itself changes (number, IFSC or holder) — a bank-name typo fix keeps it.
 */
export async function upsertWithdrawalBank(userId: string, bank: BankFields) {
  const existing = await prisma.bankAccountDetail.findUnique({ where: { userId } });
  if (!existing) return prisma.bankAccountDetail.create({ data: { userId, ...bank } });
  const changed = !sameAccount(existing, bank);
  return prisma.bankAccountDetail.update({
    where: { userId },
    data: { ...bank, ...(changed ? { isVerified: false, verifiedAt: null, verifiedById: null } : {}) },
  });
}

/** Withdrawal page: if there is no withdrawal bank account yet, take the one from the profile. */
export async function ensureWithdrawalBankFromProfile(userId: string) {
  const existing = await prisma.bankAccountDetail.findUnique({ where: { userId } });
  if (existing) return { bank: existing, fromProfile: false };
  const fromProfile = await getProfileBank(userId);
  if (!fromProfile) return { bank: null, fromProfile: false };
  return { bank: await upsertWithdrawalBank(userId, fromProfile), fromProfile: true };
}

/** Profile saved: copy complete bank details over to the withdrawal bank account. */
export async function syncProfileBankToWithdrawal(userId: string) {
  const fromProfile = await getProfileBank(userId);
  if (fromProfile) await upsertWithdrawalBank(userId, fromProfile);
}

/** Withdrawal bank saved: copy it into the profile too (branch name is left as it is). */
export async function syncWithdrawalBankToProfile(userId: string, bank: BankFields) {
  await prisma.memberProfile.updateMany({
    where: { userId },
    data: {
      bankAccountHolderName: bank.accountHolder,
      bankAccountNumber: bank.accountNumber,
      bankIfscCode: bank.ifscCode,
      bankName: bank.bankName,
    },
  });
}
