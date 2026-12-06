import { prisma } from "@/lib/prisma";

export const MAX_REFERRAL_ATTACHMENTS = 5;

export async function getAllReferralAttachments() {
  return prisma.referralAttachment.findMany({
    include: { createdBy: { select: { memberId: true, name: true } } },
    orderBy: { createdAt: "desc" },
  });
}

/** The shared pool a member can pick from when sharing their referral link. */
export async function getActiveReferralAttachments() {
  return prisma.referralAttachment.findMany({
    select: { id: true, title: true, fileUrl: true, fileName: true },
    orderBy: { createdAt: "desc" },
  });
}
