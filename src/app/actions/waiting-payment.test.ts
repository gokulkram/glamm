import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import bcrypt from "bcryptjs";

vi.mock("next-auth", () => ({ getServerSession: vi.fn() }));

import { getServerSession } from "next-auth";
import { prisma } from "@/lib/prisma";
import { getPaymentShareDetails } from "@/app/actions/waiting-payment";
import { DEFAULT_RESET_PASSWORD } from "@/lib/password-defaults";

const mockedGetServerSession = getServerSession as unknown as ReturnType<typeof vi.fn>;
const PREFIX = "dph-vitest-share-pay";
const emails = { admin: `${PREFIX}-admin@example.com`, def: `${PREFIX}-default@example.com`, own: `${PREFIX}-own@example.com` };

describe("getPaymentShareDetails", () => {
  let adminId: string;
  const orderIds: Record<"def" | "own", string> = { def: "", own: "" };

  async function cleanup() {
    const users = await prisma.user.findMany({ where: { email: { startsWith: PREFIX } }, select: { id: true } });
    const ids = users.map((u) => u.id);
    await prisma.adminAuditLog.deleteMany({ where: { actorId: { in: ids } } });
    await prisma.order.deleteMany({ where: { userId: { in: ids } } });
    await prisma.registration.deleteMany({ where: { userId: { in: ids } } });
    await prisma.user.deleteMany({ where: { id: { in: ids } } });
  }

  async function member(key: "def" | "own", memberId: string, mobile: string, password: string) {
    const user = await prisma.user.create({
      data: {
        memberId,
        name: `Share ${key}`,
        email: emails[key],
        mobile,
        passwordHash: await bcrypt.hash(password, 4),
        role: "MEMBER",
        status: "PENDING",
        registrations: { create: { method: "DIRECT_ENTRY", status: "PENDING" } },
      },
      include: { registrations: true },
    });
    const order = await prisma.order.create({
      data: {
        orderNumber: `ORD-VITEST-SHARE-${key}-${Date.now()}`,
        userId: user.id,
        amount: 300,
        purpose: "REGISTRATION_DIRECT",
        status: "CREATED",
        registration: { connect: { id: user.registrations[0]!.id } },
      },
    });
    orderIds[key] = order.id;
  }

  beforeAll(async () => {
    await cleanup();
    const admin = await prisma.user.create({
      data: { memberId: "DPHVITESTSPA", name: "Share Admin", email: emails.admin, mobile: "9700000081", passwordHash: "x", role: "SUPER_ADMIN", status: "ACTIVE" },
    });
    adminId = admin.id;
    await member("def", "DPHVITESTSPD", "9700000082", DEFAULT_RESET_PASSWORD);
    await member("own", "DPHVITESTSPO", "9700000083", "my-own-secret");
  });

  afterAll(async () => {
    await cleanup();
    await prisma.$disconnect();
  });

  it("refuses anyone but the admin", async () => {
    mockedGetServerSession.mockResolvedValueOnce({ user: { id: "x", role: "MEMBER" } });
    expect(await getPaymentShareDetails(orderIds.def)).toEqual({ ok: false, error: "Not authorized." });
  });

  it("includes the default password while the member hasn't changed it", async () => {
    mockedGetServerSession.mockResolvedValue({ user: { id: adminId, role: "SUPER_ADMIN" } });
    const res = await getPaymentShareDetails(orderIds.def);
    if (!res.ok) throw new Error(res.error);
    expect(res.details.message).toContain("Username (Member ID): DPHVITESTSPD");
    expect(res.details.message).toContain(`Password: ${DEFAULT_RESET_PASSWORD}`);
    expect(res.details.message).toContain(`/login?callbackUrl=${encodeURIComponent(`/orders/${orderIds.def}`)}`);
  });

  it("never reveals a password the member chose", async () => {
    mockedGetServerSession.mockResolvedValue({ user: { id: adminId, role: "SUPER_ADMIN" } });
    const res = await getPaymentShareDetails(orderIds.own);
    if (!res.ok) throw new Error(res.error);
    expect(res.details.message).not.toContain(DEFAULT_RESET_PASSWORD);
    expect(res.details.message).toContain("the password you set at registration");
  });
});
