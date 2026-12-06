"use server";

import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logAdminAction } from "@/lib/admin/audit";

async function requireAdminSession() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/points");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");
  return session;
}

type LedgerType = "silver" | "golden";

export async function setPointEntryStatus(
  ledgerType: LedgerType,
  entryId: string,
  status: "APPROVED" | "REVERSED",
): Promise<{ ok: boolean; error?: string }> {
  const session = await requireAdminSession();

  if (ledgerType === "silver") {
    const entry = await prisma.silverPointLedger.findUnique({ where: { id: entryId } });
    if (!entry) return { ok: false, error: "Entry not found." };
    await prisma.silverPointLedger.update({ where: { id: entryId }, data: { status } });
  } else {
    const entry = await prisma.goldenPointLedger.findUnique({ where: { id: entryId } });
    if (!entry) return { ok: false, error: "Entry not found." };
    await prisma.goldenPointLedger.update({ where: { id: entryId }, data: { status } });
  }

  await logAdminAction({
    actorId: session.user.id,
    action: status === "APPROVED" ? "APPROVE_POINT_ENTRY" : "REVERSE_POINT_ENTRY",
    targetType: ledgerType === "silver" ? "SilverPointLedger" : "GoldenPointLedger",
    targetId: entryId,
  });

  return { ok: true };
}
