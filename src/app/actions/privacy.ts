"use server";

import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const ACCOUNT_DELETION_SUBJECT = "Account deletion request";

/**
 * Account deletion is admin-reviewed, not instant self-service: orders,
 * invoices, and payment records generally need to be retained for
 * accounting/legal reasons even after a member asks to leave, so this
 * creates a tracked request (reusing the support ticket queue) rather than
 * deleting or anonymizing data immediately.
 */
export async function requestAccountDeletion(
  reason: string,
): Promise<{ ok: boolean; error?: string }> {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/dashboard/privacy");

  const existing = await prisma.supportTicket.findFirst({
    where: { userId: session.user.id, subject: ACCOUNT_DELETION_SUBJECT, status: { in: ["OPEN", "IN_PROGRESS"] } },
  });
  if (existing) {
    return { ok: false, error: "You already have a pending account deletion request." };
  }

  await prisma.supportTicket.create({
    data: {
      userId: session.user.id,
      subject: ACCOUNT_DELETION_SUBJECT,
      message: reason.trim() || "No reason given.",
      status: "OPEN",
    },
  });

  return { ok: true };
}
