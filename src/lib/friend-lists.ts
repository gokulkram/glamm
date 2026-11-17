import { prisma } from "@/lib/prisma";

export type FriendListSummary = { id: string; name: string; memberCount: number };

export async function getFriendLists(ownerId: string): Promise<FriendListSummary[]> {
  const lists = await prisma.friendList.findMany({
    where: { ownerId },
    include: { _count: { select: { members: true } } },
    orderBy: { createdAt: "asc" },
  });
  return lists.map((l) => ({ id: l.id, name: l.name, memberCount: l._count.members }));
}

export async function createFriendList(ownerId: string, name: string) {
  const trimmed = name.trim();
  if (!trimmed) throw new Error("Enter a list name.");
  if (trimmed.length > 60) throw new Error("List name is too long.");

  const existing = await prisma.friendList.findUnique({ where: { ownerId_name: { ownerId, name: trimmed } } });
  if (existing) throw new Error("You already have a list with this name.");

  return prisma.friendList.create({ data: { ownerId, name: trimmed } });
}

async function requireOwnList(ownerId: string, listId: string) {
  const list = await prisma.friendList.findUnique({ where: { id: listId } });
  if (!list || list.ownerId !== ownerId) throw new Error("List not found.");
  return list;
}

export async function deleteFriendList(ownerId: string, listId: string) {
  await requireOwnList(ownerId, listId);
  await prisma.friendList.delete({ where: { id: listId } });
}

async function assertAcceptedFriend(ownerId: string, friendUserId: string) {
  const accepted = await prisma.friendRequest.findFirst({
    where: {
      status: "ACCEPTED",
      OR: [
        { senderId: ownerId, receiverId: friendUserId },
        { senderId: friendUserId, receiverId: ownerId },
      ],
    },
  });
  if (!accepted) throw new Error("You can only add accepted friends to a list.");
}

export async function addToFriendList(ownerId: string, listId: string, friendUserId: string) {
  await requireOwnList(ownerId, listId);
  await assertAcceptedFriend(ownerId, friendUserId);

  const existing = await prisma.friendListMember.findUnique({
    where: { listId_memberId: { listId, memberId: friendUserId } },
  });
  if (existing) return existing;

  return prisma.friendListMember.create({ data: { listId, memberId: friendUserId } });
}

export async function removeFromFriendList(ownerId: string, listId: string, friendUserId: string) {
  await requireOwnList(ownerId, listId);
  await prisma.friendListMember.deleteMany({ where: { listId, memberId: friendUserId } });
}

export type FriendListDetail = {
  id: string;
  name: string;
  members: { userId: string; memberId: string; name: string; photoUrl: string | null }[];
};

export async function getFriendListWithMembers(ownerId: string, listId: string): Promise<FriendListDetail | null> {
  const list = await prisma.friendList.findUnique({
    where: { id: listId },
    include: { members: { include: { member: true }, orderBy: { createdAt: "asc" } } },
  });
  if (!list || list.ownerId !== ownerId) return null;

  return {
    id: list.id,
    name: list.name,
    members: list.members.map((m) => ({
      userId: m.member.id,
      memberId: m.member.memberId,
      name: m.member.name,
      photoUrl: m.member.photoUrl,
    })),
  };
}
