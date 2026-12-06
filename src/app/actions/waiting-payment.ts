"use server";

import bcrypt from "bcryptjs";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logAdminAction } from "@/lib/admin/audit";
import { DEFAULT_RESET_PASSWORD } from "@/lib/password-defaults";
import { REGISTRATION_TYPE_LABELS } from "@/lib/waiting-payment";

export type PaymentShareDetails = {
  message: string;
  mobile: string;
  /** Absolute URLs of the business plan images to attach. */
  imageUrls: string[];
};

/**
 * Admin-only: the ready-to-send message for an unpaid registration — login
 * details, amount and payment link, plus the business plan images.
 *
 * Passwords are stored as one-way hashes, so the real password can't be read.
 * It's only included while the account still uses the default password;
 * otherwise the member is told to use the password they chose.
 */
export async function getPaymentShareDetails(
  orderId: string,
): Promise<{ ok: true; details: PaymentShareDetails } | { ok: false; error: string }> {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "SUPER_ADMIN") return { ok: false, error: "Not authorized." };

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { user: { select: { id: true, name: true, memberId: true, mobile: true, email: true, passwordHash: true } } },
  });
  if (!order || !order.purpose.startsWith("REGISTRATION_")) return { ok: false, error: "Order not found." };
  if (order.status === "PAID") return { ok: false, error: "This registration is already paid." };

  const [usesDefaultPassword, plans] = await Promise.all([
    bcrypt.compare(DEFAULT_RESET_PASSWORD, order.user.passwordHash),
    prisma.plan.findMany({ select: { imageUrl: true }, orderBy: { createdAt: "asc" } }),
  ]);

  const baseUrl = process.env.NEXTAUTH_URL ?? "";
  const payLink = `${baseUrl}/login?callbackUrl=${encodeURIComponent(`/orders/${order.id}`)}`;
  const imageUrls = plans.map((p) => `${baseUrl}${p.imageUrl}`);

  const message = [
    "*Welcome to Digital Product Hub!*",
    "",
    `Hi ${order.user.name},`,
    `Your ${REGISTRATION_TYPE_LABELS[order.purpose] ?? "registration"} is received. Complete the payment to activate your account.`,
    "",
    "*Login details*",
    `Username (Member ID): ${order.user.memberId}`,
    `You can also log in with your mobile: ${order.user.mobile}`,
    usesDefaultPassword
      ? `Password: ${DEFAULT_RESET_PASSWORD} (please change it after login from My Profile)`
      : "Password: the password you set at registration (forgot it? use \"Forgot password\" on the login page)",
    "",
    `*Amount to pay:* ₹${order.amount.toString()}`,
    `*Order:* ${order.orderNumber}`,
    "",
    "*Log in & pay here:*",
    payLink,
    ...(imageUrls.length ? ["", "*Business plan:*", ...imageUrls] : []),
  ].join("\n");

  await logAdminAction({
    actorId: session.user.id,
    action: "SHARE_PAYMENT_DETAILS",
    targetType: "Order",
    targetId: order.id,
    metadata: { memberId: order.user.memberId, includedDefaultPassword: usesDefaultPassword },
  });

  return { ok: true, details: { message, mobile: order.user.mobile, imageUrls } };
}
