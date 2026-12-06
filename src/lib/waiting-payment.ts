import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";

/**
 * Registrations that aren't complete yet because their order hasn't been paid.
 * Every registration type (Direct, Referral, Re-registration, Customer) only
 * becomes successful once its payment is verified (markOrderPaid).
 */
export const WAITING_PAYMENT_WHERE: Prisma.OrderWhereInput = {
  purpose: { startsWith: "REGISTRATION_" },
  status: { in: ["CREATED", "PENDING"] },
};

export const REGISTRATION_TYPE_LABELS: Record<string, string> = {
  REGISTRATION_DIRECT: "Direct Entry",
  REGISTRATION_REFERRAL: "Referral Entry",
  REGISTRATION_RE: "Re-Registration",
  REGISTRATION_MEMBER_CREATED: "Customer",
};

/** Unpaid registrations are deactivated after this many days without payment (or since the admin re-activated them). */
export const AUTO_DEACTIVATE_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;

/** Pending-payment count for the admin badge: deactivated accounts aren't waiting on anything. */
export function countWaitingForPayment() {
  return prisma.order.count({ where: { ...WAITING_PAYMENT_WHERE, user: { status: { in: ["PENDING", "ACTIVE"] } } } });
}

/**
 * Deactivates (INACTIVE — can't log in) every member/customer who has never
 * paid a registration and whose unpaid registration order has had no activity
 * for AUTO_DEACTIVATE_DAYS. "Activity" is the order's updatedAt, which the
 * admin's Activate resets, so a re-activated member gets a fresh 30 days.
 * Members with any paid registration are never touched.
 */
export async function deactivateExpiredUnpaidRegistrations(now = new Date(), onlyUserIds?: string[]): Promise<string[]> {
  const cutoff = new Date(now.getTime() - AUTO_DEACTIVATE_DAYS * DAY_MS);
  // onlyUserIds limits the sweep (tests use it so they never touch real accounts).
  const scope = onlyUserIds ? Prisma.sql`AND u.id IN (${Prisma.join(onlyUserIds.length ? onlyUserIds : [""])})` : Prisma.empty;
  const rows = await prisma.$queryRaw<{ memberId: string }[]>`
    UPDATE "User" u SET status = 'INACTIVE'
    WHERE u.role IN ('MEMBER', 'CUSTOMER') ${scope}
      AND u.status IN ('PENDING', 'ACTIVE')
      AND EXISTS (SELECT 1 FROM "Order" o WHERE o."userId" = u.id AND o.purpose LIKE 'REGISTRATION_%' AND o.status IN ('CREATED', 'PENDING'))
      AND NOT EXISTS (SELECT 1 FROM "Order" o WHERE o."userId" = u.id AND o.purpose LIKE 'REGISTRATION_%' AND o.status IN ('CREATED', 'PENDING') AND o."updatedAt" >= ${cutoff})
      AND NOT EXISTS (SELECT 1 FROM "Order" o WHERE o."userId" = u.id AND o.purpose LIKE 'REGISTRATION_%' AND o.status = 'PAID')
    RETURNING u."memberId"`;
  return rows.map((r) => r.memberId);
}

let lastSweepAt = 0;
/** Same sweep, at most every 10 minutes — cheap enough to call on admin page loads. */
export async function deactivateExpiredUnpaidRegistrationsThrottled() {
  if (Date.now() - lastSweepAt < 10 * 60 * 1000) return;
  lastSweepAt = Date.now();
  await deactivateExpiredUnpaidRegistrations().catch(() => {
    lastSweepAt = 0;
  });
}

/** When an unpaid registration will be auto-deactivated. */
export function autoDeactivateAt(lastActivity: Date) {
  return new Date(lastActivity.getTime() + AUTO_DEACTIVATE_DAYS * DAY_MS);
}

/**
 * The unpaid registration order a member must pay before using their account:
 * set only while they have never paid any registration. Goes by payment, not
 * account status — accounts made while "auto activate" was on are ACTIVE
 * without having paid. A paid member with an unpaid re-registration is not
 * locked out.
 */
export async function getRequiredPaymentOrderId(userId: string): Promise<string | null> {
  const [unpaid, paid] = await Promise.all([
    prisma.order.findFirst({
      where: { userId, ...WAITING_PAYMENT_WHERE },
      orderBy: { createdAt: "asc" },
      select: { id: true },
    }),
    prisma.order.findFirst({
      where: { userId, purpose: { startsWith: "REGISTRATION_" }, status: "PAID" },
      select: { id: true },
    }),
  ]);
  return unpaid && !paid ? unpaid.id : null;
}
