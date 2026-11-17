import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { prisma } from "@/lib/prisma";
import { placeAsNewRoot, placeUnderSponsor } from "@/lib/tree/placement";
import { placeReEntryAsNewRoot, placeReEntryUnderPlacement } from "@/lib/reentry/placement";
import {
  getReEntryCandidatesInDownline,
  resolveReEntryTargetByMemberId,
  isValidReEntryTargetForViewer,
} from "@/lib/reentry/candidates";

const EMAIL_FILTER = "dph-vitest-reentry-candidates";
let orderCounter = 0;

async function makeUser(memberId: string, email: string) {
  return prisma.user.create({
    data: {
      memberId,
      name: memberId,
      email,
      mobile: `97${memberId.slice(-8).padStart(8, "0")}`,
      passwordHash: "x",
      role: "MEMBER",
      status: "ACTIVE",
    },
  });
}

async function makeOrder(userId: string) {
  orderCounter += 1;
  return prisma.order.create({
    data: {
      orderNumber: `ORD-VITEST-REENTRYCAND-${Date.now()}-${orderCounter}`,
      userId,
      amount: 300,
      purpose: "REGISTRATION_RE",
    },
  });
}

describe("re-entry candidate discovery (downline-scoped)", () => {
  beforeAll(async () => {
    await prisma.reEntryPlacement.deleteMany({ where: { user: { email: { contains: EMAIL_FILTER } } } });
    await prisma.order.deleteMany({ where: { user: { email: { contains: EMAIL_FILTER } } } });
    await prisma.treePlacement.deleteMany({ where: { user: { email: { contains: EMAIL_FILTER } } } });
    await prisma.user.deleteMany({ where: { email: { contains: EMAIL_FILTER } } });
  });

  afterAll(async () => {
    await prisma.reEntryPlacement.deleteMany({ where: { user: { email: { contains: EMAIL_FILTER } } } });
    await prisma.order.deleteMany({ where: { user: { email: { contains: EMAIL_FILTER } } } });
    await prisma.treePlacement.deleteMany({ where: { user: { email: { contains: EMAIL_FILTER } } } });
    await prisma.user.deleteMany({ where: { email: { contains: EMAIL_FILTER } } });
    await prisma.$disconnect();
  });

  it("lists a downline member who has an open re-entry slot, and excludes outsiders", async () => {
    const viewer = await makeUser("DPHRCVIEWER1", `${EMAIL_FILTER}-viewer1@example.com`);
    await placeAsNewRoot(viewer.id);

    const downlineMember = await makeUser("DPHRCDOWN1", `${EMAIL_FILTER}-down1@example.com`);
    await placeUnderSponsor(downlineMember.id, viewer.id);
    const downlineOrder = await makeOrder(downlineMember.id);
    const downlineReEntry = await placeReEntryAsNewRoot(downlineMember.id, downlineOrder.id);

    const outsider = await makeUser("DPHRCOUT1", `${EMAIL_FILTER}-out1@example.com`);
    await placeAsNewRoot(outsider.id);
    const outsiderOrder = await makeOrder(outsider.id);
    await placeReEntryAsNewRoot(outsider.id, outsiderOrder.id);

    const candidates = await getReEntryCandidatesInDownline(viewer.id);
    const memberIds = candidates.map((c) => c.memberId);

    expect(memberIds).toContain("DPHRCDOWN1");
    expect(memberIds).not.toContain("DPHRCOUT1");
    expect(candidates.find((c) => c.memberId === "DPHRCDOWN1")?.reEntryPlacementId).toBe(downlineReEntry.id);
  });

  it("excludes a downline member whose re-entry placement is already full", async () => {
    const viewer = await makeUser("DPHRCVIEWER2", `${EMAIL_FILTER}-viewer2@example.com`);
    await placeAsNewRoot(viewer.id);

    const downlineMember = await makeUser("DPHRCDOWN2", `${EMAIL_FILTER}-down2@example.com`);
    await placeUnderSponsor(downlineMember.id, viewer.id);
    const order = await makeOrder(downlineMember.id);
    const placement = await placeReEntryAsNewRoot(downlineMember.id, order.id);

    for (let i = 1; i <= 3; i++) {
      const filler = await makeUser(`DPHRCFILL${i}`, `${EMAIL_FILTER}-fill${i}@example.com`);
      const fillerOrder = await makeOrder(filler.id);
      await placeReEntryUnderPlacement(filler.id, fillerOrder.id, placement.id);
    }

    const candidates = await getReEntryCandidatesInDownline(viewer.id);
    expect(candidates.map((c) => c.memberId)).not.toContain("DPHRCDOWN2");
  });

  it("resolveReEntryTargetByMemberId accepts a valid downline member with an open slot", async () => {
    const viewer = await makeUser("DPHRCVIEWER3", `${EMAIL_FILTER}-viewer3@example.com`);
    await placeAsNewRoot(viewer.id);

    const downlineMember = await makeUser("DPHRCDOWN3", `${EMAIL_FILTER}-down3@example.com`);
    await placeUnderSponsor(downlineMember.id, viewer.id);
    const order = await makeOrder(downlineMember.id);
    const placement = await placeReEntryAsNewRoot(downlineMember.id, order.id);

    const result = await resolveReEntryTargetByMemberId(viewer.id, "DPHRCDOWN3");
    expect(result).toEqual({ ok: true, placementId: placement.id });
  });

  it("resolveReEntryTargetByMemberId rejects a member outside the viewer's downline", async () => {
    const viewer = await makeUser("DPHRCVIEWER4", `${EMAIL_FILTER}-viewer4@example.com`);
    await placeAsNewRoot(viewer.id);

    const outsider = await makeUser("DPHRCOUT4", `${EMAIL_FILTER}-out4@example.com`);
    await placeAsNewRoot(outsider.id);
    const order = await makeOrder(outsider.id);
    await placeReEntryAsNewRoot(outsider.id, order.id);

    const result = await resolveReEntryTargetByMemberId(viewer.id, "DPHRCOUT4");
    expect(result.ok).toBe(false);
  });

  it("resolveReEntryTargetByMemberId rejects a downline member with no re-entry placement at all", async () => {
    const viewer = await makeUser("DPHRCVIEWER5", `${EMAIL_FILTER}-viewer5@example.com`);
    await placeAsNewRoot(viewer.id);

    const downlineMember = await makeUser("DPHRCDOWN5", `${EMAIL_FILTER}-down5@example.com`);
    await placeUnderSponsor(downlineMember.id, viewer.id);

    const result = await resolveReEntryTargetByMemberId(viewer.id, "DPHRCDOWN5");
    expect(result.ok).toBe(false);
  });

  it("isValidReEntryTargetForViewer re-validates a candidate placement id server-side", async () => {
    const viewer = await makeUser("DPHRCVIEWER6", `${EMAIL_FILTER}-viewer6@example.com`);
    await placeAsNewRoot(viewer.id);

    const downlineMember = await makeUser("DPHRCDOWN6", `${EMAIL_FILTER}-down6@example.com`);
    await placeUnderSponsor(downlineMember.id, viewer.id);
    const order = await makeOrder(downlineMember.id);
    const placement = await placeReEntryAsNewRoot(downlineMember.id, order.id);

    expect(await isValidReEntryTargetForViewer(viewer.id, placement.id)).toBe(true);

    const outsider = await makeUser("DPHRCOUT6", `${EMAIL_FILTER}-out6@example.com`);
    await placeAsNewRoot(outsider.id);
    const outsiderOrder = await makeOrder(outsider.id);
    const outsiderPlacement = await placeReEntryAsNewRoot(outsider.id, outsiderOrder.id);

    expect(await isValidReEntryTargetForViewer(viewer.id, outsiderPlacement.id)).toBe(false);
  });
});
