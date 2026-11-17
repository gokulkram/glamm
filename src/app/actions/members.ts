"use server";

import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logAdminAction } from "@/lib/admin/audit";

async function requireAdminSession() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/members");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");
  return session;
}

const VALID_STATUSES = ["PENDING", "ACTIVE", "SUSPENDED", "INACTIVE"] as const;
type Status = (typeof VALID_STATUSES)[number];

export async function setUserStatus(
  userId: string,
  nextStatus: Status,
): Promise<{ ok: boolean; error?: string }> {
  const session = await requireAdminSession();

  if (!VALID_STATUSES.includes(nextStatus)) {
    return { ok: false, error: "Invalid status." };
  }

  const target = await prisma.user.findUnique({ where: { id: userId } });
  if (!target) return { ok: false, error: "Member not found." };
  if (target.role === "SUPER_ADMIN") {
    return { ok: false, error: "Cannot change another admin's status here." };
  }

  await prisma.user.update({ where: { id: userId }, data: { status: nextStatus } });

  await logAdminAction({
    actorId: session.user.id,
    action: "SET_USER_STATUS",
    targetType: "User",
    targetId: userId,
    metadata: { from: target.status, to: nextStatus },
  });

  return { ok: true };
}
