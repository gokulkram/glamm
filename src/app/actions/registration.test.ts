import { describe, it, expect, vi, beforeAll, afterAll } from "vitest";
import { prisma } from "@/lib/prisma";

vi.mock("next-auth", () => ({ getServerSession: vi.fn() }));

import { getServerSession } from "next-auth";
import { createReRegistrationOrder, registerMemberCreated } from "@/app/actions/registration";
import { initialActionState } from "@/lib/registration/types";
import { deleteMemberPhoto } from "@/lib/public-storage";

const mockedGetServerSession = getServerSession as unknown as ReturnType<typeof vi.fn>;

function fd(obj: Record<string, string>, photo?: File) {
  const f = new FormData();
  for (const [k, v] of Object.entries(obj)) f.set(k, v);
  f.set("photo", photo ?? new File(["fake-photo-bytes"], "photo.jpg", { type: "image/jpeg" }));
  return f;
}

function redirectPath(error: unknown): string | null {
  const digest = (error as { digest?: string })?.digest ?? "";
  const msg = (error as Error)?.message ?? "";
  const match = (digest + " " + msg).match(/\/(orders|login)\S*/i);
  return match ? match[0] : null;
}

const TEST_EMAIL_FILTER = "dph-vitest-reg";

describe("registration actions requiring a session", () => {
  let sponsorId: string;
  let sponsorMemberId: string;
  let originalRegistrationId: string;

  beforeAll(async () => {
    await prisma.reEntryPlacement.deleteMany({ where: { user: { email: { contains: TEST_EMAIL_FILTER } } } });
    await prisma.order.deleteMany({ where: { user: { email: { contains: TEST_EMAIL_FILTER } } } });
    await prisma.registration.deleteMany({ where: { user: { email: { contains: TEST_EMAIL_FILTER } } } });
    await prisma.silverPointLedger.deleteMany({ where: { user: { email: { contains: TEST_EMAIL_FILTER } } } });
    await prisma.goldenPointLedger.deleteMany({ where: { user: { email: { contains: TEST_EMAIL_FILTER } } } });
    await prisma.bonusPointLedger.deleteMany({ where: { user: { email: { contains: TEST_EMAIL_FILTER } } } });
    await prisma.memberProfile.deleteMany({ where: { user: { email: { contains: TEST_EMAIL_FILTER } } } });
    await prisma.user.deleteMany({ where: { email: { contains: TEST_EMAIL_FILTER } } });

    const sponsor = await prisma.user.create({
      data: {
        memberId: "DPHVITEST1",
        name: "Sponsor Member",
        email: `${TEST_EMAIL_FILTER}-sponsor@example.com`,
        mobile: "9700000001",
        passwordHash: "x",
        role: "MEMBER",
        status: "ACTIVE",
        profile: { create: { referralCode: "DPHVITEST1" } },
        registrations: { create: { method: "DIRECT_ENTRY", status: "ACTIVE" } },
      },
      include: { registrations: true },
    });
    sponsorId = sponsor.id;
    sponsorMemberId = sponsor.memberId;
    originalRegistrationId = sponsor.registrations[0]!.id;
  });

  afterAll(async () => {
    const usersWithPhotos = await prisma.user.findMany({
      where: { email: { contains: TEST_EMAIL_FILTER } },
      select: { photoUrl: true },
    });
    for (const u of usersWithPhotos) await deleteMemberPhoto(u.photoUrl);

    await prisma.reEntryPlacement.deleteMany({ where: { user: { email: { contains: TEST_EMAIL_FILTER } } } });
    await prisma.order.deleteMany({ where: { user: { email: { contains: TEST_EMAIL_FILTER } } } });
    await prisma.registration.deleteMany({ where: { user: { email: { contains: TEST_EMAIL_FILTER } } } });
    await prisma.silverPointLedger.deleteMany({ where: { user: { email: { contains: TEST_EMAIL_FILTER } } } });
    await prisma.goldenPointLedger.deleteMany({ where: { user: { email: { contains: TEST_EMAIL_FILTER } } } });
    await prisma.bonusPointLedger.deleteMany({ where: { user: { email: { contains: TEST_EMAIL_FILTER } } } });
    await prisma.memberProfile.deleteMany({ where: { user: { email: { contains: TEST_EMAIL_FILTER } } } });
    await prisma.user.deleteMany({ where: { email: { contains: TEST_EMAIL_FILTER } } });
    await prisma.$disconnect();
  });

  it("redirects to /login when not authenticated (re-registration)", async () => {
    mockedGetServerSession.mockResolvedValueOnce(null);
    let path: string | null = null;
    try {
      await createReRegistrationOrder(null, "9876543210");
    } catch (e) {
      path = redirectPath(e);
    }
    expect(path).toMatch(/^\/login/);
  });

  it("creates a new Registration + Order linked to the original registration", async () => {
    mockedGetServerSession.mockResolvedValue({
      user: { id: sponsorId, memberId: sponsorMemberId, role: "MEMBER", status: "ACTIVE" },
    });

    // A bad mobile number is rejected before anything is created.
    const bad = await createReRegistrationOrder(null, "12345");
    expect(bad.status).toBe("error");
    expect(await prisma.registration.count({ where: { userId: sponsorId, method: "RE_REGISTRATION" } })).toBe(0);

    let path: string | null = null;
    try {
      await createReRegistrationOrder(null, "9876543210");
    } catch (e) {
      path = redirectPath(e);
    }
    expect(path).toMatch(/^\/orders\//);

    const registrations = await prisma.registration.findMany({ where: { userId: sponsorId } });
    const reRegistration = registrations.find((r) => r.method === "RE_REGISTRATION");
    expect(reRegistration).toBeTruthy();
    expect(reRegistration?.parentRegistrationId).toBe(originalRegistrationId);

    const order = await prisma.order.findFirst({ where: { registration: { id: reRegistration!.id } } });
    expect(order?.purpose).toBe("REGISTRATION_RE");
    expect(order?.status).toBe("CREATED");
    expect(order?.bonusMobile).toBe("9876543210");
  });

  it("rejects member-created registration from a non-MEMBER session", async () => {
    mockedGetServerSession.mockResolvedValue({
      user: { id: sponsorId, memberId: sponsorMemberId, role: "CUSTOMER", status: "ACTIVE" },
    });

    const result = await registerMemberCreated(
      initialActionState,
      fd({
        customerName: "Test Customer",
        customerEmail: `${TEST_EMAIL_FILTER}-customer-rejected@example.com`,
        customerMobile: "9700000002",
        initialPassword: "Password123",
        consent: "on",
      }),
    );

    expect(result.status).toBe("error");
  });

  it("creates a customer account + order when a MEMBER registers a customer", async () => {
    mockedGetServerSession.mockResolvedValue({
      user: { id: sponsorId, memberId: sponsorMemberId, role: "MEMBER", status: "ACTIVE" },
    });

    let path: string | null = null;
    try {
      await registerMemberCreated(
        initialActionState,
        fd({
          customerName: "Test Customer",
          customerEmail: `${TEST_EMAIL_FILTER}-customer@example.com`,
          customerMobile: "9700000003",
          initialPassword: "Password123",
          consent: "on",
        }),
      );
    } catch (e) {
      path = redirectPath(e);
    }
    expect(path).toMatch(/^\/orders\/.*share=1/);

    const customer = await prisma.user.findUnique({
      where: { email: `${TEST_EMAIL_FILTER}-customer@example.com` },
      include: { registrations: true, orders: true },
    });
    expect(customer?.role).toBe("CUSTOMER");
    expect(customer?.status).toBe("PENDING");
    expect(customer?.registrations[0]?.method).toBe("MEMBER_CREATED");
    expect(customer?.registrations[0]?.sponsorId).toBe(sponsorId);
    expect(customer?.orders[0]?.purpose).toBe("REGISTRATION_MEMBER_CREATED");
  });
});
