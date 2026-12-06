import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { prisma } from "@/lib/prisma";
import { placeAsNewRoot, placeUnderSponsor } from "@/lib/tree/placement";
import { getApplicationLevelChart } from "@/lib/level-chart";

const EMAIL_FILTER = "dph-vitest-levelchart";

async function makeMember(memberId: string, email: string, city?: string) {
  return prisma.user.create({
    data: {
      memberId,
      name: memberId,
      email,
      mobile: `93${memberId.slice(-8).padStart(8, "0")}`,
      passwordHash: "x",
      role: "MEMBER",
      status: "ACTIVE",
      profile: { create: { referralCode: memberId, city } },
    },
  });
}

describe("getApplicationLevelChart", () => {
  beforeAll(async () => {
    await prisma.registration.deleteMany({ where: { user: { email: { contains: EMAIL_FILTER } } } });
    await prisma.treePlacement.deleteMany({ where: { user: { email: { contains: EMAIL_FILTER } } } });
    await prisma.memberProfile.deleteMany({ where: { user: { email: { contains: EMAIL_FILTER } } } });
    await prisma.user.deleteMany({ where: { email: { contains: EMAIL_FILTER } } });
  });

  afterAll(async () => {
    await prisma.registration.deleteMany({ where: { user: { email: { contains: EMAIL_FILTER } } } });
    await prisma.treePlacement.deleteMany({ where: { user: { email: { contains: EMAIL_FILTER } } } });
    await prisma.memberProfile.deleteMany({ where: { user: { email: { contains: EMAIL_FILTER } } } });
    await prisma.user.deleteMany({ where: { email: { contains: EMAIL_FILTER } } });
    await prisma.$disconnect();
  });

  it("puts a Direct Entry root member at level 9 with every level above blank", async () => {
    const root = await makeMember("DPHLVLCHT1", `${EMAIL_FILTER}-root1@example.com`, "Chennai");
    await placeAsNewRoot(root.id);

    const chain = await getApplicationLevelChart(root.id);
    expect(chain).toHaveLength(9);
    expect(chain[8]).toMatchObject({ level: 9, memberId: "DPHLVLCHT1", city: "Chennai" });
    expect(chain.slice(0, 8).every((row) => row === null)).toBe(true);
  });

  it("walks a multi-generation referral chain up from the newest member", async () => {
    const root = await makeMember("DPHLVLCHT2", `${EMAIL_FILTER}-root2@example.com`);
    await placeAsNewRoot(root.id);
    const child = await makeMember("DPHLVLCHT2C", `${EMAIL_FILTER}-child2@example.com`);
    await placeUnderSponsor(child.id, root.id);
    const grandchild = await makeMember("DPHLVLCHT2GC", `${EMAIL_FILTER}-gc2@example.com`);
    await placeUnderSponsor(grandchild.id, child.id);
    const greatGrandchild = await makeMember("DPHLVLCHT2GGC", `${EMAIL_FILTER}-ggc2@example.com`);
    await placeUnderSponsor(greatGrandchild.id, grandchild.id);

    const chain = await getApplicationLevelChart(greatGrandchild.id);
    expect(chain[8]?.memberId).toBe("DPHLVLCHT2GGC");
    expect(chain[7]?.memberId).toBe("DPHLVLCHT2GC");
    expect(chain[6]?.memberId).toBe("DPHLVLCHT2C");
    expect(chain[5]?.memberId).toBe("DPHLVLCHT2");
    expect(chain.slice(0, 5).every((row) => row === null)).toBe(true);
  });

  it("falls back to the Registration sponsor for a customer with no tree placement, then continues via the sponsor's placement", async () => {
    const root = await makeMember("DPHLVLCHT3", `${EMAIL_FILTER}-root3@example.com`);
    await placeAsNewRoot(root.id);
    const member = await makeMember("DPHLVLCHT3M", `${EMAIL_FILTER}-member3@example.com`);
    await placeUnderSponsor(member.id, root.id);

    const customer = await prisma.user.create({
      data: {
        memberId: "DPHLVLCHT3CUST",
        name: "Customer Three",
        email: `${EMAIL_FILTER}-cust3@example.com`,
        mobile: "9399999999",
        passwordHash: "x",
        role: "CUSTOMER",
        status: "PENDING",
        profile: { create: { referralCode: "DPHLVLCHT3CUST" } },
        registrations: { create: { method: "MEMBER_CREATED", status: "PENDING", sponsorId: member.id } },
      },
    });

    const chain = await getApplicationLevelChart(customer.id);
    expect(chain[8]?.memberId).toBe("DPHLVLCHT3CUST");
    expect(chain[7]?.memberId).toBe("DPHLVLCHT3M");
    expect(chain[6]?.memberId).toBe("DPHLVLCHT3");
    expect(chain.slice(0, 6).every((row) => row === null)).toBe(true);
  });

  it("returns all-null rows for a user with no placement and no registration sponsor", async () => {
    const lone = await prisma.user.create({
      data: {
        memberId: "DPHLVLCHT4LONE",
        name: "Lone User",
        email: `${EMAIL_FILTER}-lone4@example.com`,
        mobile: "9499999999",
        passwordHash: "x",
        role: "CUSTOMER",
        status: "PENDING",
      },
    });

    const chain = await getApplicationLevelChart(lone.id);
    expect(chain[8]?.memberId).toBe("DPHLVLCHT4LONE");
    expect(chain.slice(0, 8).every((row) => row === null)).toBe(true);
  });

  it("hides an upline's photo and mobile when they turn them off, but never the viewer's own", async () => {
    const upline = await makeMember("DPHLVLCHT5", `${EMAIL_FILTER}-up5@example.com`);
    await prisma.user.update({ where: { id: upline.id }, data: { photoUrl: "/member-photos/up5.jpg" } });
    await placeAsNewRoot(upline.id);
    const viewer = await makeMember("DPHLVLCHT5V", `${EMAIL_FILTER}-viewer5@example.com`);
    await prisma.user.update({ where: { id: viewer.id }, data: { photoUrl: "/member-photos/v5.jpg" } });
    await placeUnderSponsor(viewer.id, upline.id);

    // Shown by default.
    let chain = await getApplicationLevelChart(viewer.id);
    expect(chain[7]).toMatchObject({ photoUrl: "/member-photos/up5.jpg", mobile: upline.mobile });

    // Both turned off: the upline's row hides them; the viewer's own row still shows theirs.
    await prisma.memberProfile.update({
      where: { userId: upline.id },
      data: { showPhotoInLevelChart: false, showMobileInLevelChart: false },
    });
    await prisma.memberProfile.update({
      where: { userId: viewer.id },
      data: { showPhotoInLevelChart: false, showMobileInLevelChart: false },
    });
    chain = await getApplicationLevelChart(viewer.id);
    expect(chain[7]).toMatchObject({ photoUrl: null, mobile: null });
    expect(chain[8]).toMatchObject({ photoUrl: "/member-photos/v5.jpg", mobile: viewer.mobile });

    // Only the mobile hidden.
    await prisma.memberProfile.update({ where: { userId: upline.id }, data: { showPhotoInLevelChart: true } });
    chain = await getApplicationLevelChart(viewer.id);
    expect(chain[7]).toMatchObject({ photoUrl: "/member-photos/up5.jpg", mobile: null });
  });
});
