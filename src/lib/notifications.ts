import { prisma } from "@/lib/prisma";

/**
 * In-app notifications. `link` is the page tapping the notification opens
 * (e.g. /dashboard/friends/requests); leave it out when there's nowhere to go.
 */
export async function createNotification(userId: string, title: string, message: string, link?: string | null) {
  return prisma.notification.create({ data: { userId, title, message, link: link ?? null } });
}

export async function createNotificationsForUsers(
  userIds: string[],
  title: string,
  message: string,
  link?: string | null,
): Promise<void> {
  if (userIds.length === 0) return;
  await prisma.notification.createMany({
    data: userIds.map((userId) => ({ userId, title, message, link: link ?? null })),
  });
}

/**
 * Same as createNotification, but never throws: a notification is a courtesy,
 * so failing to write one must not undo the action that triggered it.
 */
export async function notifySafely(userId: string, title: string, message: string, link?: string | null) {
  try {
    await createNotification(userId, title, message, link);
  } catch (error) {
    console.error("Could not create notification", error);
  }
}

export async function getRecentNotifications(userId: string, limit = 15) {
  return prisma.notification.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: limit,
  });
}

export async function getUnreadNotificationCount(userId: string): Promise<number> {
  return prisma.notification.count({ where: { userId, readAt: null } });
}

export async function markAllNotificationsRead(userId: string): Promise<void> {
  await prisma.notification.updateMany({ where: { userId, readAt: null }, data: { readAt: new Date() } });
}

/** Older notifications made before links were stored: work out a link from the title. */
export function fallbackNotificationLink(title: string): string | null {
  if (title === "New friend request") return "/dashboard/friends/requests";
  if (title === "New announcement") return "/dashboard/announcements";
  if (/photo/i.test(title)) return "/dashboard/profile";
  return null;
}

export function notificationLink(n: { title: string; link: string | null }): string | null {
  return n.link ?? fallbackNotificationLink(n.title);
}
