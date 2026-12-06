import { prisma } from "@/lib/prisma";
import { createNotification, notifySafely } from "@/lib/notifications";

const MAX_MESSAGE_LENGTH = 2000;
const ONLINE_THRESHOLD_MS = 90 * 1000;
const TYPING_THRESHOLD_MS = 6 * 1000;

export type FriendStatus = "friends" | "pending_outgoing" | "pending_incoming" | "none";

export type ChatContact = {
  userId: string;
  memberId: string;
  name: string;
  photoUrl: string | null;
  relation: "sponsor" | "downline" | "company";
  friendStatus: FriendStatus;
  friendRequestId: string | null;
  isOnline: boolean;
  dateOfBirth: string | null;
  isBlockedByMe: boolean;
  bio: string | null;
  statusText: string | null;
  coverPhotoUrl: string | null;
};

type ContactUser = {
  id: string;
  memberId: string;
  name: string;
  photoUrl: string | null;
  lastActiveAt: Date | null;
  profile: {
    showOnlineStatus: boolean;
    dateOfBirth: Date | null;
    bio: string | null;
    statusText: string | null;
    coverPhotoUrl: string | null;
  } | null;
};

function isOnline(user: { lastActiveAt: Date | null; profile: { showOnlineStatus: boolean } | null }): boolean {
  if (user.profile && !user.profile.showOnlineStatus) return false;
  return !!user.lastActiveAt && Date.now() - user.lastActiveAt.getTime() < ONLINE_THRESHOLD_MS;
}

/** One is an ancestor of the other, at any depth — "my legs" plus my sponsor. */
async function isSameLineage(aUserId: string, bUserId: string): Promise<boolean> {
  const [a, b] = await Promise.all([
    prisma.treePlacement.findUnique({ where: { userId: aUserId }, select: { path: true } }),
    prisma.treePlacement.findUnique({ where: { userId: bUserId }, select: { path: true } }),
  ]);
  if (!a || !b) return false;
  return a.path.startsWith(`${b.path}.`) || b.path.startsWith(`${a.path}.`);
}

/**
 * Two users may send messages once `canApproach` allows it (same lineage,
 * OR the receiver has opted into company-wide reachability) AND have an
 * accepted FriendRequest between them. `canApproach` bounds who can even be
 * approached; the friend request/accept step is what actually opens chat.
 */
async function canApproach(senderId: string, receiverId: string): Promise<boolean> {
  if (await isSameLineage(senderId, receiverId)) return true;
  const receiverProfile = await prisma.memberProfile.findUnique({
    where: { userId: receiverId },
    select: { chatReachability: true },
  });
  return receiverProfile?.chatReachability === "ALL_COMPANY";
}

async function getAcceptedFriendRequest(aUserId: string, bUserId: string) {
  return prisma.friendRequest.findFirst({
    where: {
      status: "ACCEPTED",
      OR: [
        { senderId: aUserId, receiverId: bUserId },
        { senderId: bUserId, receiverId: aUserId },
      ],
    },
  });
}

export async function isBlocked(aUserId: string, bUserId: string): Promise<boolean> {
  const row = await prisma.blockedUser.findFirst({
    where: {
      OR: [
        { blockerId: aUserId, blockedId: bUserId },
        { blockerId: bUserId, blockedId: aUserId },
      ],
    },
  });
  return !!row;
}

async function assertFriends(userId: string, otherUserId: string): Promise<void> {
  if (await isBlocked(userId, otherUserId)) {
    throw new Error("You can't message this contact — one of you has blocked the other.");
  }
  const accepted = await getAcceptedFriendRequest(userId, otherUserId);
  if (!accepted) {
    throw new Error("You can only chat with a contact once they've accepted your friend request.");
  }
}

async function assertMessageVisible(userId: string, messageId: string) {
  const message = await prisma.message.findUnique({ where: { id: messageId } });
  if (!message || (message.senderId !== userId && message.receiverId !== userId)) {
    throw new Error("Message not found.");
  }
  return message;
}

/**
 * The contact gallery: a member's sponsor plus everyone in their own
 * downline, at any depth ("all under my legs") — not just direct slots —
 * plus any other member company-wide who has opted their own reachability
 * setting into "All Company Members" (deduplicated against the lineage
 * list). Each contact carries whether you're already friends, have a
 * pending request either way, or haven't connected yet, plus a lightweight
 * online flag based on recent activity (see /api/presence/heartbeat),
 * which a contact can also choose to hide entirely.
 */
export async function getChatContacts(userId: string): Promise<ChatContact[]> {
  const profileSelect = {
    profile: { select: { showOnlineStatus: true, dateOfBirth: true, bio: true, statusText: true, coverPhotoUrl: true } },
  } as const;

  const placement = await prisma.treePlacement.findUnique({
    where: { userId },
    include: { parent: { include: { user: { include: profileSelect } } } },
  });
  if (!placement) return [];

  const [descendants, requests, blockedRows] = await Promise.all([
    prisma.treePlacement.findMany({
      where: { path: { startsWith: `${placement.path}.` } },
      include: { user: { include: profileSelect } },
      orderBy: { level: "asc" },
    }),
    prisma.friendRequest.findMany({
      where: { OR: [{ senderId: userId }, { receiverId: userId }] },
    }),
    prisma.blockedUser.findMany({
      where: { OR: [{ blockerId: userId }, { blockedId: userId }] },
    }),
  ]);

  const blockedWithMe = new Set<string>();
  for (const b of blockedRows) {
    blockedWithMe.add(b.blockerId === userId ? b.blockedId : b.blockerId);
  }

  const lineageUserIds = new Set<string>([userId]);
  if (placement.parent) lineageUserIds.add(placement.parent.userId);
  for (const d of descendants) lineageUserIds.add(d.userId);

  const companyMembers = await prisma.user.findMany({
    where: {
      role: "MEMBER",
      id: { notIn: Array.from(lineageUserIds) },
      profile: { chatReachability: "ALL_COMPANY" },
    },
    include: profileSelect,
  });

  const requestByOtherUser = new Map<string, (typeof requests)[number]>();
  for (const req of requests) {
    const otherUserId = req.senderId === userId ? req.receiverId : req.senderId;
    requestByOtherUser.set(otherUserId, req);
  }

  function toContact(user: ContactUser, relation: ChatContact["relation"]): ChatContact {
    const req = requestByOtherUser.get(user.id);
    let friendStatus: FriendStatus = "none";
    if (req) {
      if (req.status === "ACCEPTED") friendStatus = "friends";
      else if (req.status === "PENDING") friendStatus = req.senderId === userId ? "pending_outgoing" : "pending_incoming";
    }
    return {
      userId: user.id,
      memberId: user.memberId,
      name: user.name,
      photoUrl: user.photoUrl,
      relation,
      friendStatus,
      friendRequestId: req?.status === "PENDING" ? req.id : null,
      isOnline: isOnline(user),
      dateOfBirth: user.profile?.dateOfBirth ? user.profile.dateOfBirth.toISOString().slice(0, 10) : null,
      isBlockedByMe: blockedWithMe.has(user.id),
      bio: user.profile?.bio ?? null,
      statusText: user.profile?.statusText ?? null,
      coverPhotoUrl: user.profile?.coverPhotoUrl ?? null,
    };
  }

  const contacts: ChatContact[] = [];
  if (placement.parent) {
    contacts.push(toContact(placement.parent.user, "sponsor"));
  }
  for (const d of descendants) {
    contacts.push(toContact(d.user, "downline"));
  }
  for (const m of companyMembers) {
    contacts.push(toContact(m, "company"));
  }

  // A sender outside the lineage who approached this user solely because
  // *this user's own* reachability is ALL_COMPANY (the sender need not have
  // opted in themselves) wouldn't otherwise appear above — without this,
  // their pending request would exist in the database but never be visible
  // to accept/decline.
  const includedIds = new Set(contacts.map((c) => c.userId));
  const extraUserIds = Array.from(requestByOtherUser.keys()).filter((id) => !includedIds.has(id));
  if (extraUserIds.length > 0) {
    const extraUsers = await prisma.user.findMany({
      where: { id: { in: extraUserIds } },
      include: profileSelect,
    });
    for (const u of extraUsers) {
      contacts.push(toContact(u, "company"));
    }
  }

  return contacts;
}

export async function sendFriendRequest(senderId: string, receiverId: string) {
  if (senderId === receiverId) throw new Error("You can't send yourself a friend request.");

  if (await isBlocked(senderId, receiverId)) {
    throw new Error("You can't send a friend request to this member.");
  }

  const approachable = await canApproach(senderId, receiverId);
  if (!approachable) {
    throw new Error(
      "You can only send friend requests to your sponsor, someone in your own downline, or a member who allows company-wide chat requests.",
    );
  }

  const existingAccepted = await getAcceptedFriendRequest(senderId, receiverId);
  if (existingAccepted) throw new Error("You're already friends.");

  // If they already sent a pending request, accepting it (rather than
  // creating a second, reverse row) is the natural "mutual" outcome.
  const reversePending = await prisma.friendRequest.findFirst({
    where: { senderId: receiverId, receiverId: senderId, status: "PENDING" },
  });
  const sender = await prisma.user.findUnique({ where: { id: senderId }, select: { name: true } });

  if (reversePending) {
    const accepted = await prisma.friendRequest.update({
      where: { id: reversePending.id },
      data: { status: "ACCEPTED", respondedAt: new Date() },
    });
    await notifySafely(
      receiverId,
      "Friend request accepted",
      `${sender?.name ?? "A member"} accepted your friend request. Say hello!`,
      `/dashboard/chat?with=${senderId}`,
    );
    return accepted;
  }

  const existing = await prisma.friendRequest.findUnique({
    where: { senderId_receiverId: { senderId, receiverId } },
  });

  const notifyReceiver = () =>
    createNotification(
      receiverId,
      "New friend request",
      `${sender?.name ?? "A member"} sent you a friend request.`,
      "/dashboard/friends/requests",
    );

  if (existing) {
    if (existing.status === "PENDING") throw new Error("Friend request already sent.");
    // A previously declined request can be sent again.
    const reopened = await prisma.friendRequest.update({
      where: { id: existing.id },
      data: { status: "PENDING", respondedAt: null },
    });
    await notifyReceiver();
    return reopened;
  }

  const created = await prisma.friendRequest.create({ data: { senderId, receiverId, status: "PENDING" } });
  await notifyReceiver();
  return created;
}

export async function getPendingIncomingCount(userId: string): Promise<number> {
  return prisma.friendRequest.count({ where: { receiverId: userId, status: "PENDING" } });
}

export async function respondToFriendRequest(
  userId: string,
  requestId: string,
  accept: boolean,
) {
  const request = await prisma.friendRequest.findUnique({ where: { id: requestId } });
  if (!request || request.receiverId !== userId) {
    throw new Error("Friend request not found.");
  }
  if (request.status !== "PENDING") {
    throw new Error("This friend request has already been responded to.");
  }

  const updated = await prisma.friendRequest.update({
    where: { id: requestId },
    data: { status: accept ? "ACCEPTED" : "DECLINED", respondedAt: new Date() },
  });
  // Only acceptances are announced; a declined sender isn't told.
  if (accept) {
    const me = await prisma.user.findUnique({ where: { id: userId }, select: { name: true } });
    await notifySafely(
      request.senderId,
      "Friend request accepted",
      `${me?.name ?? "A member"} accepted your friend request. Say hello!`,
      `/dashboard/chat?with=${userId}`,
    );
  }
  return updated;
}

/** Unfriends a contact — deletes whatever accepted FriendRequest exists between the two. */
export async function removeFriend(userId: string, otherUserId: string): Promise<void> {
  const accepted = await getAcceptedFriendRequest(userId, otherUserId);
  if (!accepted) throw new Error("You're not friends with this member.");
  await prisma.friendRequest.delete({ where: { id: accepted.id } });
}

/** Blocking also ends any existing friendship/pending request between the two. */
export async function blockUser(userId: string, targetId: string): Promise<void> {
  if (userId === targetId) throw new Error("You can't block yourself.");

  await prisma.blockedUser.upsert({
    where: { blockerId_blockedId: { blockerId: userId, blockedId: targetId } },
    update: {},
    create: { blockerId: userId, blockedId: targetId },
  });

  await prisma.friendRequest.deleteMany({
    where: {
      OR: [
        { senderId: userId, receiverId: targetId },
        { senderId: targetId, receiverId: userId },
      ],
    },
  });
}

export async function unblockUser(userId: string, targetId: string): Promise<void> {
  await prisma.blockedUser.deleteMany({ where: { blockerId: userId, blockedId: targetId } });
}

export async function getBlockedUsers(userId: string) {
  const rows = await prisma.blockedUser.findMany({
    where: { blockerId: userId },
    include: { blocked: { select: { id: true, name: true, memberId: true, photoUrl: true } } },
    orderBy: { createdAt: "desc" },
  });
  return rows.map((r) => ({
    userId: r.blocked.id,
    name: r.blocked.name,
    memberId: r.blocked.memberId,
    photoUrl: r.blocked.photoUrl,
    blockedAt: r.createdAt,
  }));
}

export type ConversationMessage = {
  id: string;
  senderId: string;
  type: "TEXT" | "IMAGE" | "VOICE";
  body: string | null;
  attachmentUrl: string | null;
  durationSec: number | null;
  createdAt: Date;
  editedAt: Date | null;
  isDeleted: boolean;
  isForwarded: boolean;
  pinnedAt: Date | null;
  starredByMe: boolean;
  reactions: { emoji: string; userId: string }[];
  replyTo: { id: string; senderId: string; type: "TEXT" | "IMAGE" | "VOICE"; preview: string } | null;
  /** Only meaningful for messages the caller sent; null for messages they received. */
  read: boolean | null;
};

export async function getConversation(userId: string, otherUserId: string): Promise<ConversationMessage[]> {
  await assertFriends(userId, otherUserId);

  const pairFilter = {
    OR: [
      { senderId: userId, receiverId: otherUserId },
      { senderId: otherUserId, receiverId: userId },
    ],
  };

  const [messages, reactions, stars, otherProfile] = await Promise.all([
    prisma.message.findMany({ where: pairFilter, orderBy: { createdAt: "asc" } }),
    prisma.messageReaction.findMany({ where: { message: pairFilter } }),
    prisma.starredMessage.findMany({ where: { userId, message: pairFilter } }),
    prisma.memberProfile.findUnique({ where: { userId: otherUserId }, select: { readReceiptsEnabled: true } }),
  ]);

  await prisma.message.updateMany({
    where: { senderId: otherUserId, receiverId: userId, readAt: null },
    data: { readAt: new Date() },
  });

  const messageById = new Map(messages.map((m) => [m.id, m]));
  const reactionsByMessage = new Map<string, { emoji: string; userId: string }[]>();
  for (const r of reactions) {
    const list = reactionsByMessage.get(r.messageId) ?? [];
    list.push({ emoji: r.emoji, userId: r.userId });
    reactionsByMessage.set(r.messageId, list);
  }
  const starredSet = new Set(stars.map((s) => s.messageId));
  const otherReadReceiptsEnabled = otherProfile?.readReceiptsEnabled ?? true;

  return messages.map((m) => {
    const isDeleted = !!m.deletedAt;
    const replySource = m.replyToId ? messageById.get(m.replyToId) : undefined;
    const isOwn = m.senderId === userId;

    return {
      id: m.id,
      senderId: m.senderId,
      type: m.type,
      body: isDeleted ? null : m.body,
      attachmentUrl: isDeleted ? null : m.attachmentUrl,
      durationSec: isDeleted ? null : m.durationSec,
      createdAt: m.createdAt,
      editedAt: m.editedAt,
      isDeleted,
      isForwarded: m.isForwarded,
      pinnedAt: m.pinnedAt,
      starredByMe: starredSet.has(m.id),
      reactions: reactionsByMessage.get(m.id) ?? [],
      replyTo: replySource
        ? {
            id: replySource.id,
            senderId: replySource.senderId,
            type: replySource.type,
            preview: replySource.deletedAt
              ? "This message was deleted"
              : replySource.body ?? (replySource.type === "IMAGE" ? "Photo" : "Voice message"),
          }
        : null,
      read: isOwn ? !!m.readAt && otherReadReceiptsEnabled : null,
    };
  });
}

export async function sendMessage(
  senderId: string,
  receiverId: string,
  rawBody: string,
  replyToId?: string | null,
) {
  const body = rawBody.trim();
  if (!body) throw new Error("Message cannot be empty.");
  if (body.length > MAX_MESSAGE_LENGTH) throw new Error(`Message is too long (max ${MAX_MESSAGE_LENGTH} characters).`);

  await assertFriends(senderId, receiverId);

  if (replyToId) {
    const original = await assertMessageVisible(senderId, replyToId);
    const isSamePair =
      (original.senderId === senderId && original.receiverId === receiverId) ||
      (original.senderId === receiverId && original.receiverId === senderId);
    if (!isSamePair) throw new Error("Can't reply to a message outside this conversation.");
  }

  return prisma.message.create({
    data: { senderId, receiverId, type: "TEXT", body, replyToId: replyToId || null },
  });
}

/** Sends an image or voice message — the attachment must already be uploaded; this just records it. */
export async function sendMediaMessage(
  senderId: string,
  receiverId: string,
  type: "IMAGE" | "VOICE",
  attachmentUrl: string,
  durationSec?: number,
) {
  await assertFriends(senderId, receiverId);

  return prisma.message.create({
    data: { senderId, receiverId, type, attachmentUrl, durationSec },
  });
}

export async function editMessage(userId: string, messageId: string, rawBody: string) {
  const body = rawBody.trim();
  if (!body) throw new Error("Message cannot be empty.");
  if (body.length > MAX_MESSAGE_LENGTH) throw new Error(`Message is too long (max ${MAX_MESSAGE_LENGTH} characters).`);

  const message = await prisma.message.findUnique({ where: { id: messageId } });
  if (!message || message.senderId !== userId) throw new Error("Message not found.");
  if (message.deletedAt) throw new Error("Can't edit a deleted message.");
  if (message.type !== "TEXT") throw new Error("Only text messages can be edited.");

  return prisma.message.update({ where: { id: messageId }, data: { body, editedAt: new Date() } });
}

export async function deleteMessageForEveryone(userId: string, messageId: string) {
  const message = await prisma.message.findUnique({ where: { id: messageId } });
  if (!message || message.senderId !== userId) throw new Error("Message not found.");
  if (message.deletedAt) return message;

  return prisma.message.update({
    where: { id: messageId },
    data: { deletedAt: new Date(), body: null, attachmentUrl: null, durationSec: null, pinnedAt: null },
  });
}

/** Reacting again with the same emoji removes it; a different emoji replaces it. */
export async function toggleReaction(userId: string, messageId: string, emoji: string) {
  const message = await assertMessageVisible(userId, messageId);
  const other = message.senderId === userId ? message.receiverId : message.senderId;
  await assertFriends(userId, other);

  const existing = await prisma.messageReaction.findUnique({
    where: { messageId_userId: { messageId, userId } },
  });
  if (existing) {
    if (existing.emoji === emoji) {
      await prisma.messageReaction.delete({ where: { id: existing.id } });
      return null;
    }
    return prisma.messageReaction.update({ where: { id: existing.id }, data: { emoji } });
  }
  return prisma.messageReaction.create({ data: { messageId, userId, emoji } });
}

export async function toggleStar(userId: string, messageId: string) {
  await assertMessageVisible(userId, messageId);

  const existing = await prisma.starredMessage.findUnique({
    where: { userId_messageId: { userId, messageId } },
  });
  if (existing) {
    await prisma.starredMessage.delete({ where: { id: existing.id } });
    return false;
  }
  await prisma.starredMessage.create({ data: { userId, messageId } });
  return true;
}

export async function getStarredMessages(userId: string) {
  const rows = await prisma.starredMessage.findMany({
    where: { userId },
    include: { message: true },
    orderBy: { createdAt: "desc" },
  });
  return rows
    .filter((r) => !r.message.deletedAt)
    .map((r) => ({
      id: r.message.id,
      senderId: r.message.senderId,
      receiverId: r.message.receiverId,
      type: r.message.type,
      body: r.message.body,
      attachmentUrl: r.message.attachmentUrl,
      createdAt: r.message.createdAt,
    }));
}

/** Either participant may pin/unpin — shared state visible to both sides. */
export async function togglePin(userId: string, messageId: string) {
  const message = await assertMessageVisible(userId, messageId);
  const other = message.senderId === userId ? message.receiverId : message.senderId;
  await assertFriends(userId, other);
  if (message.deletedAt) throw new Error("Can't pin a deleted message.");

  const updated = await prisma.message.update({
    where: { id: messageId },
    data: { pinnedAt: message.pinnedAt ? null : new Date() },
  });
  return !!updated.pinnedAt;
}

export async function forwardMessage(userId: string, toUserId: string, originalMessageId: string) {
  const original = await assertMessageVisible(userId, originalMessageId);
  if (original.deletedAt) throw new Error("Can't forward a deleted message.");

  await assertFriends(userId, toUserId);

  return prisma.message.create({
    data: {
      senderId: userId,
      receiverId: toUserId,
      type: original.type,
      body: original.body,
      attachmentUrl: original.attachmentUrl,
      durationSec: original.durationSec,
      isForwarded: true,
    },
  });
}

export async function setTyping(userId: string, receiverId: string): Promise<void> {
  await prisma.typingStatus.upsert({
    where: { userId_receiverId: { userId, receiverId } },
    update: {},
    create: { userId, receiverId },
  });
}

export async function isTyping(userId: string, otherUserId: string): Promise<boolean> {
  const row = await prisma.typingStatus.findUnique({
    where: { userId_receiverId: { userId: otherUserId, receiverId: userId } },
  });
  return !!row && Date.now() - row.updatedAt.getTime() < TYPING_THRESHOLD_MS;
}

export async function archiveConversation(userId: string, otherUserId: string): Promise<void> {
  await prisma.archivedConversation.upsert({
    where: { userId_otherUserId: { userId, otherUserId } },
    update: {},
    create: { userId, otherUserId },
  });
}

export async function unarchiveConversation(userId: string, otherUserId: string): Promise<void> {
  await prisma.archivedConversation.deleteMany({ where: { userId, otherUserId } });
}

export async function getArchivedConversationIds(userId: string): Promise<string[]> {
  const rows = await prisma.archivedConversation.findMany({ where: { userId }, select: { otherUserId: true } });
  return rows.map((r) => r.otherUserId);
}

export async function searchMessages(userId: string, otherUserId: string, query: string) {
  await assertFriends(userId, otherUserId);
  const q = query.trim();
  if (!q) return [];

  const results = await prisma.message.findMany({
    where: {
      OR: [
        { senderId: userId, receiverId: otherUserId },
        { senderId: otherUserId, receiverId: userId },
      ],
      type: "TEXT",
      deletedAt: null,
      body: { contains: q, mode: "insensitive" },
    },
    orderBy: { createdAt: "asc" },
  });

  return results.map((m) => ({ id: m.id, senderId: m.senderId, body: m.body, createdAt: m.createdAt }));
}

export type ConversationSummary = {
  userId: string;
  name: string;
  memberId: string;
  photoUrl: string | null;
  isOnline: boolean;
  isTyping: boolean;
  isArchived: boolean;
  unreadCount: number;
  lastMessage: {
    body: string | null;
    type: "TEXT" | "IMAGE" | "VOICE";
    createdAt: Date;
    isOwn: boolean;
    isDeleted: boolean;
  } | null;
};

/** Every accepted friend, with last-message preview/unread count — powers the chat list's badges. */
export async function getConversationList(userId: string): Promise<ConversationSummary[]> {
  const acceptedRequests = await prisma.friendRequest.findMany({
    where: { status: "ACCEPTED", OR: [{ senderId: userId }, { receiverId: userId }] },
  });
  const friendIds = acceptedRequests.map((r) => (r.senderId === userId ? r.receiverId : r.senderId));
  if (friendIds.length === 0) return [];

  const [users, archived] = await Promise.all([
    prisma.user.findMany({
      where: { id: { in: friendIds } },
      include: { profile: { select: { showOnlineStatus: true, dateOfBirth: true } } },
    }),
    prisma.archivedConversation.findMany({ where: { userId, otherUserId: { in: friendIds } } }),
  ]);
  const archivedSet = new Set(archived.map((a) => a.otherUserId));

  const summaries = await Promise.all(
    users.map(async (u): Promise<ConversationSummary> => {
      const [lastMessage, unreadCount, typing] = await Promise.all([
        prisma.message.findFirst({
          where: { OR: [{ senderId: userId, receiverId: u.id }, { senderId: u.id, receiverId: userId }] },
          orderBy: { createdAt: "desc" },
        }),
        prisma.message.count({ where: { senderId: u.id, receiverId: userId, readAt: null } }),
        isTyping(userId, u.id),
      ]);

      return {
        userId: u.id,
        name: u.name,
        memberId: u.memberId,
        photoUrl: u.photoUrl,
        isOnline: isOnline(u),
        isTyping: typing,
        isArchived: archivedSet.has(u.id),
        unreadCount,
        lastMessage: lastMessage
          ? {
              body: lastMessage.deletedAt ? null : lastMessage.body,
              type: lastMessage.type,
              createdAt: lastMessage.createdAt,
              isOwn: lastMessage.senderId === userId,
              isDeleted: !!lastMessage.deletedAt,
            }
          : null,
      };
    }),
  );

  return summaries.sort((a, b) => {
    const at = a.lastMessage?.createdAt.getTime() ?? 0;
    const bt = b.lastMessage?.createdAt.getTime() ?? 0;
    return bt - at;
  });
}

export async function recordHeartbeat(userId: string) {
  await prisma.user.update({ where: { id: userId }, data: { lastActiveAt: new Date() } });
}
