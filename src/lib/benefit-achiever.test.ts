import { describe, it, expect, vi, beforeAll, afterAll } from "vitest";
import { prisma } from "@/lib/prisma";

vi.mock("next-auth", () => ({ getServerSession: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { getServerSession } from "next-auth";
import { highestStarTier, journeyPrizeFor, getJourneyResult } from "@/lib/benefit-achiever";
import { recordTierGift, recordGoldenPayout } from "@/app/actions/benefit-achiever";

const mockedSession = getServerSession as unknown as ReturnType<typeof vi.fn>;
const EMAIL = "dph-vitest-benefit";
const DAY = 24 * 60 * 60 * 1000;

function fd(obj: Record<string, string>) {
  const f = new FormData();
  for (const [k, v] of Object.entries(obj)) f.set(k, v);
  return f;
}

describe("benefit achiever rules", () => {
  it("picks the highest star tier where both Silver and Bonus are reached", () => {
    expect(highestStarTier(109, 500)).toBeNull();
    expect(highestStarTier(110, 110)?.tier).toBe(1);
    expect(highestStarTier(900, 799)?.tier).toBe(1);
    expect(highestStarTier(800, 800)?.tier).toBe(2);
    expect(highestStarTier(25000, 25000)?.tier).toBe(4);
  });

  it("picks the highest 50-day prize, needing both thresholds", () => {
    expect(journeyPrizeFor(12999, 20000)).toBeNull();
    expect(journeyPrizeFor(13000, 15000)?.prize).toBe("Mobile phone");
    expect(journeyPrizeFor(18000, 19999)?.prize).toBe("Mobile phone");
    expect(journeyPrizeFor(23000, 25000)?.prize).toBe("Bike");
    expect(journeyPrizeFor(29500, 30000)?.prize).toBe("Car");
  });
});

describe("benefit achiever data", () => {
  let memberId: string;
  let adminId: string;

  beforeAll(async () => {
    await cleanup();
    const admin = await prisma.user.create({
      data: { memberId: "DPHBENEFITADM", name: "Benefit Admin", email: `${EMAIL}-admin@example.com`, mobile: "9622222220", passwordHash: "x", role: "SUPER_ADMIN", status: "ACTIVE" },
    });
    adminId = admin.id;
    const registeredAt = new Date(Date.now() - 60 * DAY);
    const member = await prisma.user.create({
      data: {
        memberId: "DPHBENEFIT1",
        name: "Benefit Member",
        email: `${EMAIL}@example.com`,
        mobile: "9622222221",
        passwordHash: "x",
        role: "MEMBER",
        status: "ACTIVE",
        createdAt: registeredAt,
        profile: { create: { referralCode: "DPHBENEFIT1" } },
      },
    });
    memberId = member.id;
    const within = new Date(registeredAt.getTime() + 10 * DAY);
    const after = new Date(registeredAt.getTime() + 55 * DAY);
    await prisma.silverPointLedger.createMany({
      data: [
        { userId: memberId, points: 13000, reason: "t", sourceType: "TEST", status: "APPROVED", createdAt: within },
        { userId: memberId, points: 20000, reason: "t", sourceType: "TEST", status: "APPROVED", createdAt: after },
      ],
    });
    await prisma.bonusPointLedger.createMany({
      data: [
        { userId: memberId, points: 15000, reason: "t", sourceType: "TEST", status: "APPROVED", createdAt: within },
        { userId: memberId, points: 999, reason: "t", sourceType: "TEST", status: "PENDING", createdAt: within },
      ],
    });
    await prisma.goldenPointLedger.create({
      data: { userId: memberId, points: 12, reason: "t", sourceType: "TEST", status: "APPROVED" },
    });
    mockedSession.mockResolvedValue({ user: { id: adminId, role: "SUPER_ADMIN" } });
  });

  afterAll(async () => {
    await cleanup();
    await prisma.$disconnect();
  });

  async function cleanup() {
    const where = { user: { email: { contains: EMAIL } } };
    await prisma.benefitPayout.deleteMany({ where });
    await prisma.notification.deleteMany({ where });
    await prisma.adminAuditLog.deleteMany({ where: { actor: { email: { contains: EMAIL } } } });
    await prisma.silverPointLedger.deleteMany({ where });
    await prisma.bonusPointLedger.deleteMany({ where });
    await prisma.goldenPointLedger.deleteMany({ where });
    await prisma.journeySnapshot.deleteMany({ where });
    await prisma.memberProfile.deleteMany({ where });
    await prisma.user.deleteMany({ where: { email: { contains: EMAIL } } });
  }

  it("counts only approved points earned by the end of day 50", async () => {
    const r = await getJourneyResult(memberId);
    expect(r?.ended).toBe(true);
    expect(r?.silver).toBe(13000); // the 20,000 earned on day 55 doesn't count
    expect(r?.bonus).toBe(15000); // the pending 999 doesn't count
    expect(r?.prize?.prize).toBe("Mobile phone");
    expect(r?.recordedAt).toBeInstanceOf(Date); // finished journeys get recorded
  });

  it("never changes a recorded 50-day result, even if a back-dated point is added later", async () => {
    const before = await getJourneyResult(memberId);
    const registeredAt = (await prisma.user.findUniqueOrThrow({ where: { id: memberId } })).createdAt;
    // A late credit dated inside the 50 days (e.g. a catch-up) after the result was recorded.
    await prisma.silverPointLedger.create({
      data: { userId: memberId, points: 20000, reason: "late", sourceType: "TEST", status: "APPROVED", createdAt: new Date(registeredAt.getTime() + 20 * DAY) },
    });
    const after = await getJourneyResult(memberId);
    expect(after?.silver).toBe(before?.silver);
    expect(after?.prize?.stage).toBe(before?.prize?.stage);
    expect(after?.recordedAt?.getTime()).toBe(before?.recordedAt?.getTime());
  });

  it("records a reached tier gift once, and refuses a tier not reached", async () => {
    expect((await recordTierGift(memberId, 1, fd({}))).ok).toBe(true);
    expect((await recordTierGift(memberId, 1, fd({}))).ok).toBe(false);
    // 33,000 Silver but only 15,000 Bonus: tier 4 needs 25,000 of each.
    expect((await recordTierGift(memberId, 4, fd({}))).ok).toBe(false);
  });

  it("allows a Golden payment only above ₹1,000 unpaid and never more than unpaid", async () => {
    // 12 Golden Points = ₹1,200 unpaid.
    expect((await recordGoldenPayout(memberId, fd({ amountInr: "1300", transactionRef: "T1" }))).ok).toBe(false);
    expect((await recordGoldenPayout(memberId, fd({ amountInr: "300", transactionRef: "T2" }))).ok).toBe(true);
    // Now ₹900 unpaid — at or below the threshold, so payment is closed.
    const closed = await recordGoldenPayout(memberId, fd({ amountInr: "100", transactionRef: "T3" }));
    expect(closed.ok).toBe(false);
  });
});
