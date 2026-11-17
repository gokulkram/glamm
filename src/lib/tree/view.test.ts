import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { prisma } from "@/lib/prisma";
import { placeAsNewRoot, placeUnderSponsor } from "@/lib/tree/placement";
import { getLevelCapacityReport, getNodeWithChildren } from "@/lib/tree/view";

const EMAIL_FILTER = "dph-vitest-levelreport";

async function makeUser(memberId: string, email: string) {
  return prisma.user.create({
    data: {
      memberId,
      name: memberId,
      email,
      mobile: `95${memberId.slice(-8).padStart(8, "0")}`,
      passwordHash: "x",
      role: "MEMBER",
      status: "ACTIVE",
    },
  });
}

describe("getLevelCapacityReport", () => {
  beforeAll(async () => {
    await prisma.treePlacement.deleteMany({ where: { user: { email: { contains: EMAIL_FILTER } } } });
    await prisma.user.deleteMany({ where: { email: { contains: EMAIL_FILTER } } });
  });

  afterAll(async () => {
    await prisma.treePlacement.deleteMany({ where: { user: { email: { contains: EMAIL_FILTER } } } });
    await prisma.user.deleteMany({ where: { email: { contains: EMAIL_FILTER } } });
    await prisma.$disconnect();
  });

  it("returns null for a user with no tree placement", async () => {
    const user = await makeUser("DPHLVLNOPLACE", `${EMAIL_FILTER}-noplace@example.com`);
    const report = await getLevelCapacityReport(user.id);
    expect(report).toBeNull();
  });

  it("reports level 1 as the viewer themself, always filled 1/1", async () => {
    const root = await makeUser("DPHLVLROOT1", `${EMAIL_FILTER}-root1@example.com`);
    await placeAsNewRoot(root.id);

    const report = await getLevelCapacityReport(root.id);
    expect(report).not.toBeNull();
    expect(report![0]).toEqual({ level: 1, available: 1, filled: 1 });
  });

  it("reports correct 3^(n-1) capacity and real counts after placing a few members", async () => {
    const root = await makeUser("DPHLVLROOT2", `${EMAIL_FILTER}-root2@example.com`);
    await placeAsNewRoot(root.id);

    // Fill all 3 direct slots (level 2), then 2 of the 9 level-3 slots.
    const children = [];
    for (let i = 1; i <= 3; i++) {
      const child = await makeUser(`DPHLVLCH${i}`, `${EMAIL_FILTER}-child${i}@example.com`);
      children.push(await placeUnderSponsor(child.id, root.id));
    }
    for (let i = 1; i <= 2; i++) {
      const grandchild = await makeUser(`DPHLVLGC${i}`, `${EMAIL_FILTER}-gc${i}@example.com`);
      await placeUnderSponsor(grandchild.id, root.id);
    }

    const report = await getLevelCapacityReport(root.id);
    expect(report).toHaveLength(10);

    expect(report![0]).toEqual({ level: 1, available: 1, filled: 1 });
    expect(report![1]).toEqual({ level: 2, available: 3, filled: 3 });
    expect(report![2]).toEqual({ level: 3, available: 9, filled: 2 });
    expect(report![3]).toEqual({ level: 4, available: 27, filled: 0 });
    expect(report![4]).toEqual({ level: 5, available: 81, filled: 0 });
    // Spot-check the capacity formula holds all the way to level 10.
    expect(report![9]).toEqual({ level: 10, available: 3 ** 9, filled: 0 });
  });
});

describe("tree node photo privacy", () => {
  beforeAll(async () => {
    await prisma.treePlacement.deleteMany({ where: { user: { email: { contains: EMAIL_FILTER } } } });
    await prisma.memberProfile.deleteMany({ where: { user: { email: { contains: EMAIL_FILTER } } } });
    await prisma.user.deleteMany({ where: { email: { contains: EMAIL_FILTER } } });
  });

  afterAll(async () => {
    await prisma.treePlacement.deleteMany({ where: { user: { email: { contains: EMAIL_FILTER } } } });
    await prisma.memberProfile.deleteMany({ where: { user: { email: { contains: EMAIL_FILTER } } } });
    await prisma.user.deleteMany({ where: { email: { contains: EMAIL_FILTER } } });
    await prisma.$disconnect();
  });

  it("masks a member's real photo from everyone but themself by default", async () => {
    const root = await makeUser("DPHPHOTOROOT1", `${EMAIL_FILTER}-photoroot1@example.com`);
    await prisma.user.update({ where: { id: root.id }, data: { photoUrl: "/member-photos/real-photo.jpg" } });
    const placement = await placeAsNewRoot(root.id);

    const asOwner = await getNodeWithChildren(placement.id, root.id);
    expect(asOwner?.node.photoUrl).toBe("/member-photos/real-photo.jpg");

    const asOther = await getNodeWithChildren(placement.id, "some-other-user-id");
    expect(asOther?.node.photoUrl).toBe("/avatars/default-avatar.svg");
  });

  it("shows the real photo to others once the member opts in via showPhotoToOthers", async () => {
    const opted = await prisma.user.create({
      data: {
        memberId: "DPHPHOTOOPT1",
        name: "Opted In",
        email: `${EMAIL_FILTER}-opted1@example.com`,
        mobile: "9511111199",
        passwordHash: "x",
        role: "MEMBER",
        status: "ACTIVE",
        photoUrl: "/member-photos/opted-photo.jpg",
        profile: { create: { referralCode: "DPHPHOTOOPT1", showPhotoToOthers: true } },
      },
    });
    const placement = await placeAsNewRoot(opted.id);

    const asOther = await getNodeWithChildren(placement.id, "some-other-user-id");
    expect(asOther?.node.photoUrl).toBe("/member-photos/opted-photo.jpg");
  });
});
