import { prisma } from "@/lib/prisma";
import { createNotification } from "@/lib/notifications";

const MAX_MESSAGE_LENGTH = 2000;
const ONLINE_THRESHOLD_MS = 90 * 1000;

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
};

type ContactUser = {
  id: string;
  memberId: string;
  name: string;
  photoUrl: string | null;
  lastActiveAt: Date | null;
  profile: { showOnlineStatus: boolean; dateOfBirth: Date | null } | null;
};

function isOnline(user: ContactUser): boolean {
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

async function assertFriends(userId: string, otherUserId: string): Promise<void> {
  const accepted = await getAcceptedFriendRequest(userId, otherUserId);
  if (!accepted) {
    throw new Error("You can only chat with a contact once they've accepted your friend request.");
  }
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
  const profileSelect = { profile: { select: { showOnlineStatus: true, dateOfBirth: true } } } as const;

  const placement = await prisma.treePlacement.findUnique({
    where: { userId },
    include: { parent: { include: { user: { include: profileSelect } } } },
  });
  if (!placement) return [];

  const [descendants, requests] = await Promise.all([
    prisma.treePlacement.findMany({
      where: { path: { startsWith: `${placement.path}.` } },
      include: { user: { include: profileSelect } },
      orderBy: { level: "asc" },
    }),
    prisma.friendRequest.findMany({
      where: { OR: [{ senderId: userId }, { receiverId: userId }] },
    }),
  ]);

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
  if (reversePending) {
    return prisma.friendRequest.update({
      where: { id: reversePending.id },
      data: { status: "ACCEPTED", respondedAt: new Date() },
    });
  }

  const existing = await prisma.friendRequest.findUnique({
    where: { senderId_receiverId: { senderId, receiverId } },
  });

  const sender = await prisma.user.findUnique({ where: { id: senderId }, select: { name: true } });
  const notifyReceiver = () =>
    createNotification(receiverId, "New friend request", `${sender?.name ?? "A member"} sent you a friend request.`);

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

  return prisma.friendRequest.update({
    where: { id: requestId },
    data: { status: accept ? "ACCEPTED" : "DECLINED", respondedAt: new Date() },
  });
}

export async function getConversation(userId: string, otherUserId: string) {
  await assertFriends(userId, otherUserId);

  const messages = await prisma.message.findMany({
    where: {
      OR: [
        { senderId: userId, receiverId: otherUserId },
        { senderId: otherUserId, receiverId: userId },
      ],
    },
    orderBy: { createdAt: "asc" },
  });

  await prisma.message.updateMany({
    where: { senderId: otherUserId, receiverId: userId, readAt: null },
    data: { readAt: new Date() },
  });

  return messages;
}

export async function sendMessage(senderId: string, receiverId: string, rawBody: string) {
  const body = rawBody.trim();
  if (!body) throw new Error("Message cannot be empty.");
  if (body.length > MAX_MESSAGE_LENGTH) throw new Error(`Message is too long (max ${MAX_MESSAGE_LENGTH} characters).`);

  await assertFriends(senderId, receiverId);

  return prisma.message.create({
    data: { senderId, receiverId, type: "TEXT", body },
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

export async function recordHeartbeat(userId: string) {
  await prisma.user.update({ where: { id: userId }, data: { lastActiveAt: new Date() } });
}
