"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logAdminAction } from "@/lib/admin/audit";
import { matchMember } from "@/lib/tree/matching";
import { clearAdminAlertsCache } from "@/lib/admin-alerts";

/** Admin manual match: place a List A (Direct Entry) member into a List B member's vacant slot. */
export async function matchListMembers(listAUserId: string, listBUserId: string): Promise<{ ok: boolean; error?: string }> {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/members/matching");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  try {
    const placementId = await matchMember(listAUserId, listBUserId);
    const [a, b] = await Promise.all([
      prisma.user.findUnique({ where: { id: listAUserId }, select: { memberId: true } }),
      prisma.user.findUnique({ where: { id: listBUserId }, select: { memberId: true } }),
    ]);
    await logAdminAction({
      actorId: session.user.id,
      action: "MATCH_MEMBER",
      targetType: "TreePlacement",
      targetId: placementId,
      metadata: { listA: a?.memberId ?? listAUserId, listB: b?.memberId ?? listBUserId },
    });
    revalidatePath("/admin", "layout"); // refreshes the Members icon's waiting count too
    clearAdminAlertsCache();
    return { ok: true };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Could not match these members." };
  }
}
