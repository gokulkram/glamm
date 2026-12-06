import { prisma } from "@/lib/prisma";
import { daysUntilNextBirthday } from "@/lib/birthdays";
import type { ChatContact } from "@/lib/chat";

/** Notifications kept on the Notifications page (newest first). */
export const NOTIFICATION_PAGE_LIMIT = 100;
/** Friends' birthdays shown when they're this many days away or closer. */
export const BIRTHDAY_NOTICE_DAYS = 7;

export type UnreadChat = {
  userId: string;
  memberId: string;
  name: string;
  photoUrl: string | null;
  count: number;
  lastAt: Date;
};

/**
 * Unread chat messages, one row per sender. Built from the messages themselves
 * (not stored notifications) so it is always exactly what's unread in Chat.
 * Senders the member has blocked are left out. Photos come only from the
 * member's chat contacts, which already apply photo approval and privacy.
 */
export async function getUnreadChats(userId: string, contacts: ChatContact[]): Promise<UnreadChat[]> {
  const groups = await prisma.message.groupBy({
    by: ["senderId"],
    where: { receiverId: userId, readAt: null, deletedAt: null },
    _count: { _all: true },
    _max: { createdAt: true },
  });
  if (groups.length === 0) return [];

  const byId = new Map(contacts.map((c) => [c.userId, c]));
  const missing = groups.map((g) => g.senderId).filter((id) => !byId.has(id));
  const blocked = new Set(
    (await prisma.blockedUser.findMany({ where: { blockerId: userId }, select: { blockedId: true } })).map((b) => b.blockedId),
  );
  const others = missing.length
    ? await prisma.user.findMany({ where: { id: { in: missing } }, select: { id: true, memberId: true, name: true } })
    : [];
  const otherById = new Map(others.map((u) => [u.id, u]));

  return groups
    .filter((g) => !blocked.has(g.senderId) && !byId.get(g.senderId)?.isBlockedByMe)
    .map((g) => {
      const c = byId.get(g.senderId);
      const o = otherById.get(g.senderId);
      return {
        userId: g.senderId,
        memberId: c?.memberId ?? o?.memberId ?? "",
        name: c?.name ?? o?.name ?? "A member",
        photoUrl: c?.photoUrl ?? null,
        count: g._count._all,
        lastAt: g._max.createdAt ?? new Date(0),
      };
    })
    .sort((a, b) => b.lastAt.getTime() - a.lastAt.getTime());
}

export type BirthdayNotice = {
  userId: string;
  memberId: string;
  name: string;
  photoUrl: string | null;
  daysUntil: number;
  dateOfBirth: string;
};

/** Friends whose birthday is today or within the next BIRTHDAY_NOTICE_DAYS days, soonest first. */
export function getBirthdayNotices(contacts: ChatContact[]): BirthdayNotice[] {
  return contacts
    .filter((c): c is ChatContact & { dateOfBirth: string } => c.friendStatus === "friends" && !!c.dateOfBirth)
    .map((c) => ({
      userId: c.userId,
      memberId: c.memberId,
      name: c.name,
      photoUrl: c.photoUrl,
      dateOfBirth: c.dateOfBirth,
      daysUntil: daysUntilNextBirthday(c.dateOfBirth),
    }))
    .filter((b) => b.daysUntil <= BIRTHDAY_NOTICE_DAYS)
    .sort((a, b) => a.daysUntil - b.daysUntil);
}
