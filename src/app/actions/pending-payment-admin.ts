"use server";

import { revalidatePath } from "next/cache";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logAdminAction } from "@/lib/admin/audit";
import { clearAdminAlertsCache } from "@/lib/admin-alerts";
import { deleteMemberPhoto } from "@/lib/public-storage";
import { deleteUnpaidRegistrationAccount } from "@/lib/registration/delete-unpaid";
import { WAITING_PAYMENT_WHERE } from "@/lib/waiting-payment";

type Result = { ok: true } | { ok: false; error: string };

async function requireAdmin() {
  const session = await getServerSession(authOptions);
  return session?.user.role === "SUPER_ADMIN" ? session : null;
}

function refresh() {
  clearAdminAlertsCache();
  revalidatePath("/admin", "layout");
}

/** The account behind an unpaid registration order, if the order is still unpaid. */
async function unpaidOrderUser(orderId: string) {
  const order = await prisma.order.findFirst({
    where: { id: orderId, ...WAITING_PAYMENT_WHERE },
    select: { id: true, user: { select: { id: true, memberId: true, status: true, role: true } } },
  });
  return order && order.user.role !== "SUPER_ADMIN" ? order : null;
}

/** Blocks login for an unpaid registration's account. */
export async function deactivatePendingRegistration(orderId: string): Promise<Result> {
  const session = await requireAdmin();
  if (!session) return { ok: false, error: "Not authorized." };
  const order = await unpaidOrderUser(orderId);
  if (!order) return { ok: false, error: "This registration is no longer waiting for payment." };

  await prisma.user.update({ where: { id: order.user.id }, data: { status: "INACTIVE" } });
  await logAdminAction({
    actorId: session.user.id,
    action: "DEACTIVATE_UNPAID_REGISTRATION",
    targetType: "User",
    targetId: order.user.id,
    metadata: { memberId: order.user.memberId, from: order.user.status, orderId },
  });
  refresh();
  return { ok: true };
}

/**
 * Lets the member log in again (straight to their payment page — they still
 * have to pay) and restarts their 30 days before auto-deactivation.
 */
export async function activatePendingRegistration(orderId: string): Promise<Result> {
  const session = await requireAdmin();
  if (!session) return { ok: false, error: "Not authorized." };
  const order = await unpaidOrderUser(orderId);
  if (!order) return { ok: false, error: "This registration is no longer waiting for payment." };

  await prisma.$transaction([
    // Never paid, so back to PENDING (not ACTIVE): payment activates them.
    prisma.user.update({ where: { id: order.user.id }, data: { status: "PENDING" } }),
    // Restart the auto-deactivate clock, which runs from the order's last activity.
    prisma.order.update({ where: { id: order.id }, data: { updatedAt: new Date() } }),
  ]);
  await logAdminAction({
    actorId: session.user.id,
    action: "ACTIVATE_UNPAID_REGISTRATION",
    targetType: "User",
    targetId: order.user.id,
    metadata: { memberId: order.user.memberId, from: order.user.status, orderId },
  });
  refresh();
  return { ok: true };
}

/** Permanently deletes an unpaid registration's account (refused when that would affect other members). */
export async function deletePendingRegistration(orderId: string): Promise<Result> {
  const session = await requireAdmin();
  if (!session) return { ok: false, error: "Not authorized." };
  const order = await unpaidOrderUser(orderId);
  if (!order) return { ok: false, error: "This registration is no longer waiting for payment." };

  const result = await deleteUnpaidRegistrationAccount(order.user.id);
  if (!result.ok) return result;

  // Uploaded photo files (placeholders are left alone by deleteMemberPhoto).
  for (const url of result.photoUrls) await deleteMemberPhoto(url).catch(() => {});
  await logAdminAction({
    actorId: session.user.id,
    action: "DELETE_UNPAID_REGISTRATION",
    targetType: "User",
    targetId: order.user.id,
    metadata: { memberId: result.memberId, orderId },
  });
  refresh();
  return { ok: true };
}
