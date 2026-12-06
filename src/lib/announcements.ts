import { prisma } from "@/lib/prisma";
import { createNotificationsForUsers } from "@/lib/notifications";
import type { AnnouncementAudience } from "@prisma/client";

export const AUDIENCE_LABELS: Record<AnnouncementAudience, string> = {
  ALL_MEMBERS: "All members",
  CRICKET_TEAM_MEMBERS: "Cricket team members only",
  BLOOD_DONORS: "Blood donors only",
};

async function getAudienceUserIds(audience: AnnouncementAudience): Promise<string[]> {
  if (audience === "ALL_MEMBERS") {
    const users = await prisma.user.findMany({ where: { role: "MEMBER" }, select: { id: true } });
    return users.map((u) => u.id);
  }
  if (audience === "CRICKET_TEAM_MEMBERS") {
    const teams = await prisma.cricketTeam.findMany({ select: { registeredById: true } });
    return teams.map((t) => t.registeredById);
  }
  // BLOOD_DONORS
  const profiles = await prisma.memberProfile.findMany({
    where: { availableToDonateBlood: true },
    select: { userId: true },
  });
  return profiles.map((p) => p.userId);
}

/** Checks whether a specific user belongs to an announcement's target audience. */
export async function isUserInAudience(userId: string, audience: AnnouncementAudience): Promise<boolean> {
  if (audience === "ALL_MEMBERS") {
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { role: true } });
    return user?.role === "MEMBER";
  }
  if (audience === "CRICKET_TEAM_MEMBERS") {
    const team = await prisma.cricketTeam.findUnique({ where: { registeredById: userId } });
    return !!team;
  }
  const profile = await prisma.memberProfile.findUnique({ where: { userId }, select: { availableToDonateBlood: true } });
  return !!profile?.availableToDonateBlood;
}

export async function createAnnouncement(
  createdById: string,
  data: { imageUrl: string; caption: string | null; audience: AnnouncementAudience; days: number },
) {
  const expiresAt = new Date(Date.now() + data.days * 24 * 60 * 60 * 1000);

  const announcement = await prisma.announcement.create({
    data: {
      imageUrl: data.imageUrl,
      caption: data.caption,
      audience: data.audience,
      expiresAt,
      createdById,
    },
  });

  const recipientIds = await getAudienceUserIds(data.audience);
  await createNotificationsForUsers(
    recipientIds,
    "New announcement",
    data.caption?.trim() ? data.caption.trim() : "A new announcement was posted.",
    "/dashboard/announcements",
  );

  return announcement;
}

export async function deleteAnnouncement(id: string) {
  return prisma.announcement.delete({ where: { id } });
}

export async function getAllAnnouncements() {
  return prisma.announcement.findMany({
    include: { createdBy: { select: { memberId: true, name: true } } },
    orderBy: { createdAt: "desc" },
  });
}

/** Active (non-expired) announcements visible to this member, newest first. */
export async function getActiveAnnouncementsForUser(userId: string) {
  const active = await prisma.announcement.findMany({
    where: { expiresAt: { gt: new Date() } },
    orderBy: { createdAt: "desc" },
  });

  const visible = await Promise.all(
    active.map(async (a) => ((await isUserInAudience(userId, a.audience)) ? a : null)),
  );
  return visible.filter((a): a is NonNullable<typeof a> => a !== null);
}
