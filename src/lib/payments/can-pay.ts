import { prisma } from "@/lib/prisma";

/**
 * Who may pay a registration order: its own member, the member who
 * registered them (sponsor) — e.g. a member paying for a customer they
 * registered — or a super admin (e.g. after registering a Direct Entry
 * member from the admin login). Anyone else is refused.
 */
export async function canPayOrder(orderId: string, payerUserId: string): Promise<boolean> {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: { userId: true, registration: { select: { sponsorId: true } } },
  });
  if (!order) return false;
  if (order.userId === payerUserId) return true;
  if (order.registration?.sponsorId && order.registration.sponsorId === payerUserId) return true;
  const payer = await prisma.user.findUnique({ where: { id: payerUserId }, select: { role: true } });
  return payer?.role === "SUPER_ADMIN";
}
