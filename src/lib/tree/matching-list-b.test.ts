import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";

// Keep auto match off so placing fixture children never triggers it.
vi.mock("@/lib/settings", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/settings")>();
  return { ...actual, getSettingStrings: async (keys: string[]) => Object.fromEntries(keys.map((k) => [k, "false"])) };
});

import { prisma } from "@/lib/prisma";
import { placeAsNewRoot, placeUnderSponsor } from "@/lib/tree/placement";
import { getListB, matchMember } from "@/lib/tree/matching";

const EMAIL_FILTER = "dph-vitest-listb";
let counter = 0;

async function makeMember(tag: string, directEntry = false) {
  counter += 1;
  return prisma.user.create({
    data: {
      memberId: `DPHLB${tag}${counter}`,
      name: tag,
      email: `${EMAIL_FILTER}-${tag}-${counter}@example.com`,
      mobile: `94${String(Date.now()).slice(-6)}${String(counter).padStart(2, "0")}`,
      passwordHash: "x",
      role: "MEMBER",
      status: "ACTIVE",
      ...(directEntry ? { registrations: { create: { method: "DIRECT_ENTRY", status: "ACTIVE" } } } : {}),
    },
  });
}

async function cleanup() {
  const where = { user: { email: { contains: EMAIL_FILTER } } };
  await prisma.silverPointLedger.deleteMany({ where });
  await prisma.bonusPointLedger.deleteMany({ where });
  await prisma.goldenPointLedger.deleteMany({ where });
  // Children before parents.
  const placements = await prisma.treePlacement.findMany({ where, select: { id: true, level: true } });
  for (const p of placements.sort((a, b) => b.level - a.level)) await prisma.treePlacement.delete({ where: { id: p.id } });
  await prisma.registration.deleteMany({ where });
  await prisma.user.deleteMany({ where: { email: { contains: EMAIL_FILTER } } });
}

describe("List B falls back to 1 completed, 2 pending", () => {
  let one: { id: string };
  let two: { id: string };
  let twoChildren: string[] = [];

  beforeAll(async () => {
    await cleanup();
    one = await makeMember("ONE");
    await placeAsNewRoot(one.id);
    await placeUnderSponsor((await makeMember("ONEC")).id, one.id);

    two = await makeMember("TWO");
    await placeAsNewRoot(two.id);
    for (const tag of ["TWOA", "TWOB"]) {
      const c = await makeMember(tag);
      await placeUnderSponsor(c.id, two.id);
      twoChildren.push(c.id);
    }
  });

  afterAll(async () => {
    await cleanup();
    await prisma.$disconnect();
  });

  it("shows only 2-filled members while any exist, and refuses a 1-filled member", async () => {
    const listB = await getListB();
    expect(listB.every((b) => b.filled === 2)).toBe(true);
    expect(listB.some((b) => b.userId === two.id)).toBe(true);
    expect(listB.some((b) => b.userId === one.id)).toBe(false);

    const a = await makeMember("A1", true);
    await placeAsNewRoot(a.id);
    await expect(matchMember(a.id, one.id)).rejects.toThrow(/no longer in List B/);
  });

  it("shows 1-filled members when nobody has 2 filled, and matches into their first vacant slot", async () => {
    // Empty the 2-filled fixture.
    await prisma.treePlacement.deleteMany({ where: { userId: { in: twoChildren } } });
    twoChildren = [];

    const listB = await getListB();
    if (listB.some((b) => b.filled === 2)) return; // another member in the dev DB has 2 filled: fallback can't apply.

    const entry = listB.find((b) => b.userId === one.id);
    expect(entry).toMatchObject({ filled: 1, vacantPosition: 2 });

    const a = await makeMember("A2", true);
    await placeAsNewRoot(a.id);
    await matchMember(a.id, one.id);
    const moved = await prisma.treePlacement.findUniqueOrThrow({ where: { userId: a.id }, include: { parent: true } });
    expect(moved.parent?.userId).toBe(one.id);
    expect(moved.position).toBe(2);
  });
});
