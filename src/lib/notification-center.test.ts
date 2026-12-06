import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { prisma } from "@/lib/prisma";
import { respondToFriendRequest } from "@/lib/chat";
import { respondToBloodRequest, acceptDonorResponse } from "@/lib/blood-bank";
import { fallbackNotificationLink, notificationLink } from "@/lib/notifications";
import { getUnreadChats, getBirthdayNotices } from "@/lib/notification-center";
import type { ChatContact } from "@/lib/chat";

const EMAIL_FILTER = "dph-vitest-notif-center";
let counter = 0;

async function makeUser(tag: string) {
  counter += 1;
  return prisma.user.create({
    data: {
      memberId: `DPHNC${tag}${counter}`,
      name: tag.toUpperCase(),
      email: `${EMAIL_FILTER}-${tag}-${counter}@example.com`,
      mobile: `95${String(Date.now()).slice(-6)}${String(counter).padStart(2, "0")}`,
      passwordHash: "x",
      role: "MEMBER",
      status: "ACTIVE",
    },
  });
}

async function cleanup() {
  const mine = { email: { contains: EMAIL_FILTER } };
  await prisma.notification.deleteMany({ where: { user: mine } });
  await prisma.message.deleteMany({ where: { OR: [{ sender: mine }, { receiver: mine }] } });
  await prisma.blockedUser.deleteMany({ where: { OR: [{ blocker: mine }, { blocked: mine }] } });
  await prisma.friendRequest.deleteMany({ where: { OR: [{ sender: mine }, { receiver: mine }] } });
  await prisma.bloodDonationResponse.deleteMany({ where: { OR: [{ donor: mine }, { request: { requester: mine } }] } });
  await prisma.bloodRequest.deleteMany({ where: { requester: mine } });
  await prisma.user.deleteMany({ where: mine });
}

function contact(c: Partial<ChatContact> & { userId: string }): ChatContact {
  return {
    memberId: "X",
    name: "X",
    photoUrl: null,
    relation: "company",
    friendStatus: "friends",
    friendRequestId: null,
    isOnline: false,
    dateOfBirth: null,
    isBlockedByMe: false,
    bio: null,
    statusText: null,
    coverPhotoUrl: null,
    ...c,
  };
}

describe("notifications", () => {
  beforeAll(cleanup);
  afterAll(async () => {
    await cleanup();
    await prisma.$disconnect();
  });

  it("tells the sender, with a link to the chat, when a friend request is accepted", async () => {
    const a = await makeUser("a");
    const b = await makeUser("b");
    const req = await prisma.friendRequest.create({ data: { senderId: a.id, receiverId: b.id, status: "PENDING" } });
    await respondToFriendRequest(b.id, req.id, true);

    const [n] = await prisma.notification.findMany({ where: { userId: a.id } });
    expect(n?.title).toBe("Friend request accepted");
    expect(n?.link).toBe(`/dashboard/chat?with=${b.id}`);
  });

  it("does not tell the sender when a friend request is declined", async () => {
    const a = await makeUser("c");
    const b = await makeUser("d");
    const req = await prisma.friendRequest.create({ data: { senderId: a.id, receiverId: b.id, status: "PENDING" } });
    await respondToFriendRequest(b.id, req.id, false);
    expect(await prisma.notification.count({ where: { userId: a.id } })).toBe(0);
  });

  it("notifies the requester when a donor offers, and the donor when the offer is accepted", async () => {
    const requester = await makeUser("req");
    const donor = await makeUser("don");
    const request = await prisma.bloodRequest.create({ data: { requesterId: requester.id, bloodGroup: "O+", location: "Chennai" } });
    const response = await respondToBloodRequest(donor.id, request.id);
    await acceptDonorResponse(requester.id, response.id);

    const toRequester = await prisma.notification.findFirst({ where: { userId: requester.id } });
    expect(toRequester?.link).toBe("/dashboard/blood-bank/my-requests");
    const toDonor = await prisma.notification.findFirst({ where: { userId: donor.id } });
    expect(toDonor?.title).toBe("Blood donation offer accepted");
    expect(toDonor?.link).toBe(`/dashboard/chat?with=${requester.id}`);
  });

  it("groups unread messages by sender and leaves out blocked senders", async () => {
    const me = await makeUser("me");
    const friend = await makeUser("fr");
    const blocked = await makeUser("bl");
    await prisma.message.createMany({
      data: [
        { senderId: friend.id, receiverId: me.id, body: "hi" },
        { senderId: friend.id, receiverId: me.id, body: "there" },
        { senderId: friend.id, receiverId: me.id, body: "read", readAt: new Date() },
        { senderId: friend.id, receiverId: me.id, body: "gone", deletedAt: new Date() },
        { senderId: blocked.id, receiverId: me.id, body: "spam" },
      ],
    });
    await prisma.blockedUser.create({ data: { blockerId: me.id, blockedId: blocked.id } });

    const chats = await getUnreadChats(me.id, [contact({ userId: friend.id, name: "FRIEND", photoUrl: "/p.jpg" })]);
    expect(chats).toHaveLength(1);
    expect(chats[0]).toMatchObject({ userId: friend.id, name: "FRIEND", photoUrl: "/p.jpg", count: 2 });
  });

  it("shows friends' birthdays within a week, soonest first, and not non-friends", () => {
    const iso = (days: number) => {
      const d = new Date();
      d.setDate(d.getDate() + days);
      return new Date(1990, d.getMonth(), d.getDate()).toISOString();
    };
    const notices = getBirthdayNotices([
      contact({ userId: "1", dateOfBirth: iso(3) }),
      contact({ userId: "2", dateOfBirth: iso(0) }),
      contact({ userId: "3", dateOfBirth: iso(20) }),
      contact({ userId: "4", dateOfBirth: iso(1), friendStatus: "none" }),
    ]);
    expect(notices.map((n) => [n.userId, n.daysUntil])).toEqual([
      ["2", 0],
      ["1", 3],
    ]);
  });

  it("works out links for older notifications that were stored without one", () => {
    expect(fallbackNotificationLink("New friend request")).toBe("/dashboard/friends/requests");
    expect(notificationLink({ title: "New announcement", link: null })).toBe("/dashboard/announcements");
    expect(notificationLink({ title: "Anything", link: "/x" })).toBe("/x");
    expect(notificationLink({ title: "Anything", link: null })).toBeNull();
  });
});
