import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { prisma } from "@/lib/prisma";
import { placeAsNewRoot, placeUnderSponsor } from "@/lib/tree/placement";

const EMAIL_FILTER = "dph-vitest-tree";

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

describe("tree placement (spillover forced-matrix, server-validated)", () => {
  beforeAll(async () => {
    await prisma.treePlacement.deleteMany({ where: { user: { email: { contains: EMAIL_FILTER } } } });
    await prisma.user.deleteMany({ where: { email: { contains: EMAIL_FILTER } } });
  });

  afterAll(async () => {
    await prisma.treePlacement.deleteMany({ where: { user: { email: { contains: EMAIL_FILTER } } } });
    await prisma.user.deleteMany({ where: { email: { contains: EMAIL_FILTER } } });
    await prisma.$disconnect();
  });

  it("places a Direct Entry member as a new root at level 0", async () => {
    const root = await makeUser("DPHTREEROOT1", `${EMAIL_FILTER}-root@example.com`);
    const placement = await placeAsNewRoot(root.id);
    expect(placement.parentId).toBeNull();
    expect(placement.level).toBe(0);
    expect(placement.path).toBe(placement.id);
  });

  it("fills a sponsor's 3 direct slots before spilling over", async () => {
    const root = await makeUser("DPHTREEROOT2", `${EMAIL_FILTER}-root2@example.com`);
    const rootPlacement = await placeAsNewRoot(root.id);

    const children = [];
    for (let i = 1; i <= 3; i++) {
      const child = await makeUser(`DPHTREECH${i}`, `${EMAIL_FILTER}-child${i}@example.com`);
      children.push(await placeUnderSponsor(child.id, root.id));
    }

    expect(children.map((c) => c.position).sort()).toEqual([1, 2, 3]);
    for (const child of children) {
      expect(child.parentId).toBe(rootPlacement.id);
      expect(child.level).toBe(1);
      expect(child.path).toBe(`${rootPlacement.path}.${child.id}`);
    }

    // The 4th referral under the same sponsor must spill over onto one of
    // the sponsor's children (breadth-first), not fail and not attach
    // anywhere outside the sponsor's own subtree.
    const fourth = await makeUser("DPHTREECH4", `${EMAIL_FILTER}-child4@example.com`);
    const fourthPlacement = await placeUnderSponsor(fourth.id, root.id);

    expect(fourthPlacement.level).toBe(2);
    expect(children.map((c) => c.id)).toContain(fourthPlacement.parentId);
    expect(fourthPlacement.path.startsWith(`${rootPlacement.path}.`)).toBe(true);
  });

  it("rejects placement under a sponsor with no tree placement", async () => {
    const sponsorlessUser = await makeUser("DPHTREENOPLACE", `${EMAIL_FILTER}-noplace@example.com`);
    const referred = await makeUser("DPHTREEREFD", `${EMAIL_FILTER}-referred@example.com`);
    await expect(placeUnderSponsor(referred.id, sponsorlessUser.id)).rejects.toThrow(
      /no tree placement/i,
    );
  });

  it("never produces two children of the same parent with the same position", async () => {
    const root = await makeUser("DPHTREEROOT3", `${EMAIL_FILTER}-root3@example.com`);
    await placeAsNewRoot(root.id);

    const placements = [];
    for (let i = 1; i <= 7; i++) {
      const child = await makeUser(`DPHTREEBULK${i}`, `${EMAIL_FILTER}-bulk${i}@example.com`);
      placements.push(await placeUnderSponsor(child.id, root.id));
    }

    const seen = new Set<string>();
    for (const p of placements) {
      const key = `${p.parentId}:${p.position}`;
      expect(seen.has(key)).toBe(false);
      seen.add(key);
    }
  });
});
