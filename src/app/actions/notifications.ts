"use server";

import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import {
  getRecentNotifications,
  getUnreadNotificationCount,
  markAllNotificationsRead,
  notificationLink,
} from "@/lib/notifications";

type NotificationItem = { id: string; title: string; message: string; link: string | null; createdAt: string; read: boolean };

export async function getNotificationsAction(): Promise<
  { ok: true; notifications: NotificationItem[]; unreadCount: number } | { ok: false; error: string }
> {
  const session = await getServerSession(authOptions);
  if (!session) return { ok: false, error: "You must be logged in." };

  const [notifications, unreadCount] = await Promise.all([
    getRecentNotifications(session.user.id),
    getUnreadNotificationCount(session.user.id),
  ]);

  return {
    ok: true,
    notifications: notifications.map((n) => ({
      id: n.id,
      title: n.title,
      message: n.message,
      link: notificationLink(n),
      createdAt: n.createdAt.toISOString(),
      read: n.readAt !== null,
    })),
    unreadCount,
  };
}

export async function markNotificationsReadAction(): Promise<{ ok: true } | { ok: false; error: string }> {
  const session = await getServerSession(authOptions);
  if (!session) return { ok: false, error: "You must be logged in." };

  await markAllNotificationsRead(session.user.id);
  return { ok: true };
}
