import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { prisma } from "@/lib/prisma";
import { placeAsNewRoot, placeUnderSponsor } from "@/lib/tree/placement";
import {
  getChatContacts,
  getConversation,
  sendMessage,
  sendMediaMessage,
  sendFriendRequest,
  respondToFriendRequest,
  recordHeartbeat,
  removeFriend,
  blockUser,
  unblockUser,
  deleteMessageForEveryone,
  toggleReaction,
  togglePin,
  archiveConversation,
  unarchiveConversation,
  getArchivedConversationIds,
  searchMessages,
  getConversationList,
} from "@/lib/chat";

const EMAIL_FILTER = "dph-vitest-chat2";

async function makeUser(memberId: string, email: string) {
  return prisma.user.create({
    data: {
      memberId,
      name: memberId,
      email,
      mobile: `94${memberId.slice(-8).padStart(8, "0")}`,
      passwordHash: "x",
      role: "MEMBER",
      status: "ACTIVE",
    },
  });
}

async function makeUserWithProfile(
  memberId: string,
  email: string,
  profileOpts: { chatReachability?: "LEGS_ONLY" | "ALL_COMPANY"; showOnlineStatus?: boolean } = {},
) {
  return prisma.user.create({
    data: {
      memberId,
      name: memberId,
      email,
      mobile: `94${memberId.slice(-8).padStart(8, "0")}`,
      passwordHash: "x",
      role: "MEMBER",
      status: "ACTIVE",
      profile: { create: { referralCode: memberId, ...profileOpts } },
    },
  });
}

describe("member-to-member chat (lineage-scoped, friend-request gated)", () => {
  async function cleanup() {
    await prisma.messageReaction.deleteMany({ where: { user: { email: { contains: EMAIL_FILTER } } } });
    await prisma.starredMessage.deleteMany({ where: { user: { email: { contains: EMAIL_FILTER } } } });
    await prisma.archivedConversation.deleteMany({ where: { user: { email: { contains: EMAIL_FILTER } } } });
    await prisma.blockedUser.deleteMany({ where: { blocker: { email: { contains: EMAIL_FILTER } } } });
    await prisma.message.deleteMany({ where: { sender: { email: { contains: EMAIL_FILTER } } } });
    await prisma.friendRequest.deleteMany({ where: { sender: { email: { contains: EMAIL_FILTER } } } });
    await prisma.notification.deleteMany({ where: { user: { email: { contains: EMAIL_FILTER } } } });
    await prisma.treePlacement.deleteMany({ where: { user: { email: { contains: EMAIL_FILTER } } } });
    await prisma.memberProfile.deleteMany({ where: { user: { email: { contains: EMAIL_FILTER } } } });
    await prisma.user.deleteMany({ where: { email: { contains: EMAIL_FILTER } } });
  }

  beforeAll(cleanup);

  afterAll(async () => {
    await cleanup();
    await prisma.$disconnect();
  });

  it("lists the sponsor and the ENTIRE downline (not just direct slots) as contacts", async () => {
    const root = await makeUser("DPHCHAT2ROOT1", `${EMAIL_FILTER}-root@example.com`);
    await placeAsNewRoot(root.id);
    const child = await makeUser("DPHCHAT2CH1", `${EMAIL_FILTER}-child@example.com`);
    await placeUnderSponsor(child.id, root.id);
    const grandchild = await makeUser("DPHCHAT2GC1", `${EMAIL_FILTER}-gc@example.com`);
    await placeUnderSponsor(grandchild.id, child.id);

    // Scoped to this fixture's own users: the shared dev/test database may also
    // contain real accounts that opted into company-wide chat reachability,
    // which legitimately appear as additional "company"-relation contacts —
    // that behavior has its own dedicated tests below.
    const rootContacts = (await getChatContacts(root.id)).filter((c) => c.relation !== "company");
    expect(rootContacts.map((c) => c.userId).sort()).toEqual([child.id, grandchild.id].sort());
    expect(rootContacts.every((c) => c.relation === "downline")).toBe(true);
    expect(rootContacts.every((c) => c.friendStatus === "none")).toBe(true);
    expect(rootContacts.every((c) => c.isOnline === false)).toBe(true);

    const childContacts = (await getChatContacts(child.id)).filter((c) => c.relation !== "company");
    expect(childContacts.map((c) => c.userId).sort()).toEqual([root.id, grandchild.id].sort());
  });

  it("rejects a friend request outside the sender's own lineage", async () => {
    const rootA = await makeUser("DPHCHAT2ROOTA", `${EMAIL_FILTER}-rootA@example.com`);
    await placeAsNewRoot(rootA.id);
    const rootB = await makeUser("DPHCHAT2ROOTB", `${EMAIL_FILTER}-rootB@example.com`);
    await placeAsNewRoot(rootB.id);

    await expect(sendFriendRequest(rootA.id, rootB.id)).rejects.toThrow(/sponsor|downline/i);
  });

  it("requires an accepted friend request before two lineage members can chat", async () => {
    const root = await makeUser("DPHCHAT2ROOT2", `${EMAIL_FILTER}-root2@example.com`);
    await placeAsNewRoot(root.id);
    const child = await makeUser("DPHCHAT2CH2", `${EMAIL_FILTER}-child2@example.com`);
    await placeUnderSponsor(child.id, root.id);

    await expect(sendMessage(root.id, child.id, "Hi before friending")).rejects.toThrow(/accepted your friend request/i);

    const request = await sendFriendRequest(root.id, child.id);
    const contactsBeforeAccept = await getChatContacts(child.id);
    const rootAsContact = contactsBeforeAccept.find((c) => c.userId === root.id);
    expect(rootAsContact?.friendStatus).toBe("pending_incoming");

    await expect(sendMessage(root.id, child.id, "Still not accepted")).rejects.toThrow(/accepted your friend request/i);

    await respondToFriendRequest(child.id, request.id, true);

    await sendMessage(root.id, child.id, "Welcome to the team!");
    await sendMessage(child.id, root.id, "Thank you!");

    const conversation = await getConversation(root.id, child.id);
    expect(conversation.map((m) => m.body)).toEqual(["Welcome to the team!", "Thank you!"]);

    const contactsAfterAccept = await getChatContacts(root.id);
    expect(contactsAfterAccept.find((c) => c.userId === child.id)?.friendStatus).toBe("friends");
  });

  it("supports image and voice messages once friends, each carrying their own type/attachment/duration", async () => {
    const root = await makeUser("DPHCHAT2ROOTM", `${EMAIL_FILTER}-rootm@example.com`);
    await placeAsNewRoot(root.id);
    const child = await makeUser("DPHCHAT2CHM", `${EMAIL_FILTER}-childm@example.com`);
    await placeUnderSponsor(child.id, root.id);

    await expect(sendMediaMessage(root.id, child.id, "IMAGE", "/chat-attachments/x.jpg")).rejects.toThrow(
      /accepted your friend request/i,
    );

    const request = await sendFriendRequest(root.id, child.id);
    await respondToFriendRequest(child.id, request.id, true);

    await sendMediaMessage(root.id, child.id, "IMAGE", "/chat-attachments/photo.jpg");
    await sendMediaMessage(child.id, root.id, "VOICE", "/chat-attachments/voice.webm", 12);
    await sendMessage(root.id, child.id, "and a text one too");

    const conversation = await getConversation(root.id, child.id);
    expect(conversation).toHaveLength(3);
    expect(conversation[0]).toMatchObject({ type: "IMAGE", attachmentUrl: "/chat-attachments/photo.jpg", body: null });
    expect(conversation[1]).toMatchObject({ type: "VOICE", attachmentUrl: "/chat-attachments/voice.webm", durationSec: 12 });
    expect(conversation[2]).toMatchObject({ type: "TEXT", body: "and a text one too", attachmentUrl: null });
  });

  it("auto-accepts when both sides send a request to each other", async () => {
    const root = await makeUser("DPHCHAT2ROOT3", `${EMAIL_FILTER}-root3@example.com`);
    await placeAsNewRoot(root.id);
    const child = await makeUser("DPHCHAT2CH3", `${EMAIL_FILTER}-child3@example.com`);
    await placeUnderSponsor(child.id, root.id);

    await sendFriendRequest(root.id, child.id);
    await sendFriendRequest(child.id, root.id);

    await sendMessage(root.id, child.id, "Mutual request works");
    const conversation = await getConversation(child.id, root.id);
    expect(conversation.map((m) => m.body)).toEqual(["Mutual request works"]);
  });

  it("allows re-sending a friend request after it was declined", async () => {
    const root = await makeUser("DPHCHAT2ROOT4", `${EMAIL_FILTER}-root4@example.com`);
    await placeAsNewRoot(root.id);
    const child = await makeUser("DPHCHAT2CH4", `${EMAIL_FILTER}-child4@example.com`);
    await placeUnderSponsor(child.id, root.id);

    const first = await sendFriendRequest(root.id, child.id);
    await respondToFriendRequest(child.id, first.id, false);

    const contactsAfterDecline = await getChatContacts(root.id);
    expect(contactsAfterDecline.find((c) => c.userId === child.id)?.friendStatus).toBe("none");

    const second = await sendFriendRequest(root.id, child.id);
    expect(second.status).toBe("PENDING");
  });

  it("rejects an empty message even between friends", async () => {
    const root = await makeUser("DPHCHAT2ROOT5", `${EMAIL_FILTER}-root5@example.com`);
    await placeAsNewRoot(root.id);
    const child = await makeUser("DPHCHAT2CH5", `${EMAIL_FILTER}-child5@example.com`);
    await placeUnderSponsor(child.id, root.id);
    const request = await sendFriendRequest(root.id, child.id);
    await respondToFriendRequest(child.id, request.id, true);

    await expect(sendMessage(root.id, child.id, "   ")).rejects.toThrow(/empty/i);
  });

  it("marks a contact online only shortly after a heartbeat", async () => {
    const root = await makeUser("DPHCHAT2ROOT6", `${EMAIL_FILTER}-root6@example.com`);
    await placeAsNewRoot(root.id);
    const child = await makeUser("DPHCHAT2CH6", `${EMAIL_FILTER}-child6@example.com`);
    await placeUnderSponsor(child.id, root.id);

    const beforeHeartbeat = await getChatContacts(root.id);
    expect(beforeHeartbeat.find((c) => c.userId === child.id)?.isOnline).toBe(false);

    await recordHeartbeat(child.id);

    const afterHeartbeat = await getChatContacts(root.id);
    expect(afterHeartbeat.find((c) => c.userId === child.id)?.isOnline).toBe(true);
  });

  it("allows a friend request from outside the lineage when the receiver opted into All Company Members", async () => {
    const outsider = await makeUser("DPHCHAT2OUT1", `${EMAIL_FILTER}-outsider1@example.com`);
    await placeAsNewRoot(outsider.id);
    const companyMember = await makeUserWithProfile(
      "DPHCHAT2COMP1",
      `${EMAIL_FILTER}-company1@example.com`,
      { chatReachability: "ALL_COMPANY" },
    );
    await placeAsNewRoot(companyMember.id);

    const request = await sendFriendRequest(outsider.id, companyMember.id);
    expect(request.status).toBe("PENDING");

    await respondToFriendRequest(companyMember.id, request.id, true);
    await sendMessage(outsider.id, companyMember.id, "Hi from outside your lineage");
    const conversation = await getConversation(companyMember.id, outsider.id);
    expect(conversation.map((m) => m.body)).toEqual(["Hi from outside your lineage"]);
  });

  it("surfaces an All-Company member as a 'company' contact to every member, even outside their lineage", async () => {
    const outsider = await makeUser("DPHCHAT2OUT2", `${EMAIL_FILTER}-outsider2@example.com`);
    await placeAsNewRoot(outsider.id);
    const companyMember = await makeUserWithProfile(
      "DPHCHAT2COMP2",
      `${EMAIL_FILTER}-company2@example.com`,
      { chatReachability: "ALL_COMPANY" },
    );
    await placeAsNewRoot(companyMember.id);

    const contacts = await getChatContacts(outsider.id);
    const found = contacts.find((c) => c.userId === companyMember.id);
    expect(found?.relation).toBe("company");
  });

  it("does not surface a LEGS_ONLY (default) member as a company-wide contact to an outsider", async () => {
    const outsider = await makeUser("DPHCHAT2OUT3", `${EMAIL_FILTER}-outsider3@example.com`);
    await placeAsNewRoot(outsider.id);
    const privateMember = await makeUserWithProfile(
      "DPHCHAT2PRIV3",
      `${EMAIL_FILTER}-private3@example.com`,
      { chatReachability: "LEGS_ONLY" },
    );
    await placeAsNewRoot(privateMember.id);

    const contacts = await getChatContacts(outsider.id);
    expect(contacts.find((c) => c.userId === privateMember.id)).toBeUndefined();

    await expect(sendFriendRequest(outsider.id, privateMember.id)).rejects.toThrow(/sponsor|downline/i);
  });

  it("hides the online indicator for a contact who has turned showOnlineStatus off", async () => {
    const root = await makeUser("DPHCHAT2ROOT7", `${EMAIL_FILTER}-root7@example.com`);
    await placeAsNewRoot(root.id);
    const privateChild = await makeUserWithProfile(
      "DPHCHAT2CH7",
      `${EMAIL_FILTER}-child7@example.com`,
      { showOnlineStatus: false },
    );
    await placeUnderSponsor(privateChild.id, root.id);

    await recordHeartbeat(privateChild.id);

    const contacts = await getChatContacts(root.id);
    expect(contacts.find((c) => c.userId === privateChild.id)?.isOnline).toBe(false);
  });

  it("blocking a contact ends the friendship and prevents messaging in either direction", async () => {
    const root = await makeUser("DPHCHAT2BLK1", `${EMAIL_FILTER}-blk1@example.com`);
    await placeAsNewRoot(root.id);
    const child = await makeUser("DPHCHAT2BLKC1", `${EMAIL_FILTER}-blkc1@example.com`);
    await placeUnderSponsor(child.id, root.id);
    const request = await sendFriendRequest(root.id, child.id);
    await respondToFriendRequest(child.id, request.id, true);
    await sendMessage(root.id, child.id, "before block");

    await blockUser(root.id, child.id);

    await expect(sendMessage(root.id, child.id, "after block")).rejects.toThrow(/blocked/i);
    await expect(sendMessage(child.id, root.id, "after block reverse")).rejects.toThrow(/blocked/i);
    await expect(sendFriendRequest(child.id, root.id)).rejects.toThrow(/can't send a friend request/i);

    const contactsAfterBlock = await getChatContacts(root.id);
    expect(contactsAfterBlock.find((c) => c.userId === child.id)?.friendStatus).toBe("none");
    expect(contactsAfterBlock.find((c) => c.userId === child.id)?.isBlockedByMe).toBe(true);

    await unblockUser(root.id, child.id);
    const contactsAfterUnblock = await getChatContacts(root.id);
    expect(contactsAfterUnblock.find((c) => c.userId === child.id)?.isBlockedByMe).toBe(false);

    // Unblocking does not restore the friendship — a fresh request is required.
    await expect(sendMessage(root.id, child.id, "still not friends")).rejects.toThrow(/accepted your friend request/i);
  });

  it("removing a friend re-locks the conversation until a new request is accepted", async () => {
    const root = await makeUser("DPHCHAT2RM1", `${EMAIL_FILTER}-rm1@example.com`);
    await placeAsNewRoot(root.id);
    const child = await makeUser("DPHCHAT2RMC1", `${EMAIL_FILTER}-rmc1@example.com`);
    await placeUnderSponsor(child.id, root.id);
    const request = await sendFriendRequest(root.id, child.id);
    await respondToFriendRequest(child.id, request.id, true);
    await sendMessage(root.id, child.id, "hi");

    await removeFriend(root.id, child.id);

    await expect(sendMessage(root.id, child.id, "after remove")).rejects.toThrow(/accepted your friend request/i);
    await expect(removeFriend(root.id, child.id)).rejects.toThrow(/not friends/i);

    const second = await sendFriendRequest(root.id, child.id);
    await respondToFriendRequest(child.id, second.id, true);
    await sendMessage(root.id, child.id, "friends again");
    const conversation = await getConversation(root.id, child.id);
    expect(conversation.map((m) => m.body)).toEqual(["hi", "friends again"]);
  });

  it("soft-deletes a message, masking its body/attachment while keeping the row", async () => {
    const root = await makeUser("DPHCHAT2DEL1", `${EMAIL_FILTER}-del1@example.com`);
    await placeAsNewRoot(root.id);
    const child = await makeUser("DPHCHAT2DELC1", `${EMAIL_FILTER}-delc1@example.com`);
    await placeUnderSponsor(child.id, root.id);
    const request = await sendFriendRequest(root.id, child.id);
    await respondToFriendRequest(child.id, request.id, true);
    const sent = await sendMessage(root.id, child.id, "delete me");

    await expect(deleteMessageForEveryone(child.id, sent.id)).rejects.toThrow(/not found/i);

    await deleteMessageForEveryone(root.id, sent.id);

    const conversation = await getConversation(root.id, child.id);
    const deleted = conversation.find((m) => m.id === sent.id);
    expect(deleted?.isDeleted).toBe(true);
    expect(deleted?.body).toBeNull();
  });

  it("toggling a reaction: same emoji removes it, a different emoji replaces it", async () => {
    const root = await makeUser("DPHCHAT2RX1", `${EMAIL_FILTER}-rx1@example.com`);
    await placeAsNewRoot(root.id);
    const child = await makeUser("DPHCHAT2RXC1", `${EMAIL_FILTER}-rxc1@example.com`);
    await placeUnderSponsor(child.id, root.id);
    const request = await sendFriendRequest(root.id, child.id);
    await respondToFriendRequest(child.id, request.id, true);
    const sent = await sendMessage(root.id, child.id, "react to this");

    await toggleReaction(child.id, sent.id, "👍");
    let conversation = await getConversation(root.id, child.id);
    expect(conversation.find((m) => m.id === sent.id)?.reactions).toEqual([{ emoji: "👍", userId: child.id }]);

    await toggleReaction(child.id, sent.id, "❤️");
    conversation = await getConversation(root.id, child.id);
    expect(conversation.find((m) => m.id === sent.id)?.reactions).toEqual([{ emoji: "❤️", userId: child.id }]);

    await toggleReaction(child.id, sent.id, "❤️");
    conversation = await getConversation(root.id, child.id);
    expect(conversation.find((m) => m.id === sent.id)?.reactions).toEqual([]);
  });

  it("pinning a message is shared state visible to both participants", async () => {
    const root = await makeUser("DPHCHAT2PIN1", `${EMAIL_FILTER}-pin1@example.com`);
    await placeAsNewRoot(root.id);
    const child = await makeUser("DPHCHAT2PINC1", `${EMAIL_FILTER}-pinc1@example.com`);
    await placeUnderSponsor(child.id, root.id);
    const request = await sendFriendRequest(root.id, child.id);
    await respondToFriendRequest(child.id, request.id, true);
    const sent = await sendMessage(root.id, child.id, "pin this");

    const pinned = await togglePin(child.id, sent.id);
    expect(pinned).toBe(true);

    const fromRoot = await getConversation(root.id, child.id);
    expect(fromRoot.find((m) => m.id === sent.id)?.pinnedAt).not.toBeNull();

    const unpinned = await togglePin(root.id, sent.id);
    expect(unpinned).toBe(false);

    const fromChild = await getConversation(child.id, root.id);
    expect(fromChild.find((m) => m.id === sent.id)?.pinnedAt).toBeNull();
  });

  it("archiving a conversation is per-user, not shared with the other participant", async () => {
    const root = await makeUser("DPHCHAT2ARC1", `${EMAIL_FILTER}-arc1@example.com`);
    await placeAsNewRoot(root.id);
    const child = await makeUser("DPHCHAT2ARCC1", `${EMAIL_FILTER}-arcc1@example.com`);
    await placeUnderSponsor(child.id, root.id);
    const request = await sendFriendRequest(root.id, child.id);
    await respondToFriendRequest(child.id, request.id, true);

    await archiveConversation(root.id, child.id);

    expect(await getArchivedConversationIds(root.id)).toEqual([child.id]);
    expect(await getArchivedConversationIds(child.id)).toEqual([]);

    await unarchiveConversation(root.id, child.id);
    expect(await getArchivedConversationIds(root.id)).toEqual([]);
  });

  it("searches message history by text, case-insensitively, skipping deleted messages", async () => {
    const root = await makeUser("DPHCHAT2SRCH1", `${EMAIL_FILTER}-srch1@example.com`);
    await placeAsNewRoot(root.id);
    const child = await makeUser("DPHCHAT2SRCHC1", `${EMAIL_FILTER}-srchc1@example.com`);
    await placeUnderSponsor(child.id, root.id);
    const request = await sendFriendRequest(root.id, child.id);
    await respondToFriendRequest(child.id, request.id, true);

    await sendMessage(root.id, child.id, "Let's meet for Lunch tomorrow");
    const toDelete = await sendMessage(child.id, root.id, "lunch sounds great");
    await sendMessage(root.id, child.id, "unrelated message");
    await deleteMessageForEveryone(child.id, toDelete.id);

    const results = await searchMessages(root.id, child.id, "lunch");
    expect(results.map((r) => r.body)).toEqual(["Let's meet for Lunch tomorrow"]);
  });

  it("lists conversations most-recently-active first, with unread count and last-message preview", async () => {
    const root = await makeUser("DPHCHAT2CL1", `${EMAIL_FILTER}-cl1@example.com`);
    await placeAsNewRoot(root.id);
    const childA = await makeUser("DPHCHAT2CLA1", `${EMAIL_FILTER}-cla1@example.com`);
    await placeUnderSponsor(childA.id, root.id);
    const childB = await makeUser("DPHCHAT2CLB1", `${EMAIL_FILTER}-clb1@example.com`);
    await placeUnderSponsor(childB.id, root.id);

    const reqA = await sendFriendRequest(root.id, childA.id);
    await respondToFriendRequest(childA.id, reqA.id, true);
    const reqB = await sendFriendRequest(root.id, childB.id);
    await respondToFriendRequest(childB.id, reqB.id, true);

    await sendMessage(root.id, childA.id, "first, to A");
    await sendMessage(childB.id, root.id, "then, unread from B");

    const list = await getConversationList(root.id);
    expect(list.map((c) => c.userId)).toEqual([childB.id, childA.id]);
    expect(list.find((c) => c.userId === childB.id)?.unreadCount).toBe(1);
    expect(list.find((c) => c.userId === childB.id)?.lastMessage?.body).toBe("then, unread from B");
    expect(list.find((c) => c.userId === childA.id)?.unreadCount).toBe(0);
  });
});
