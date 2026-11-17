"use server";

import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logAdminAction } from "@/lib/admin/audit";

const MIN_APPROVAL_NOTE_LENGTH = 20;

async function requireAdminSession() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/reward-rules");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");
  return session;
}

/**
 * Flips a RewardRule's enabled state. Enabling REQUIRES a non-trivial
 * written note citing the legal approval obtained for this specific rule —
 * the system cannot verify legal approval itself, but it can refuse to make
 * this change silently or casually. Every change is written to the admin
 * audit log, never only to the rule row.
 */
export async function toggleRewardRule(
  ruleId: string,
  nextEnabled: boolean,
  approvalNote: string,
): Promise<{ ok: boolean; error?: string }> {
  const session = await requireAdminSession();

  const rule = await prisma.rewardRule.findUnique({ where: { id: ruleId } });
  if (!rule) return { ok: false, error: "Reward rule not found." };

  if (nextEnabled && approvalNote.trim().length < MIN_APPROVAL_NOTE_LENGTH) {
    return {
      ok: false,
      error: `Enabling a reward rule requires a written note (at least ${MIN_APPROVAL_NOTE_LENGTH} characters) citing the specific legal approval obtained for it — e.g. "Approved per [counsel]'s memo dated YYYY-MM-DD, ref #...". A reward rule must not be enabled without this.`,
    };
  }

  await prisma.rewardRule.update({
    where: { id: ruleId },
    data: {
      isEnabled: nextEnabled,
      legalReviewNote: nextEnabled
        ? approvalNote.trim()
        : "Disabled. Previous note: " + rule.legalReviewNote,
      updatedByAdminId: session.user.id,
    },
  });

  await logAdminAction({
    actorId: session.user.id,
    action: nextEnabled ? "ENABLE_REWARD_RULE" : "DISABLE_REWARD_RULE",
    targetType: "RewardRule",
    targetId: ruleId,
    metadata: { code: rule.code, note: approvalNote.trim() || null },
  });

  return { ok: true };
}
