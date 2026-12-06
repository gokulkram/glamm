import { describe, it, expect, vi, beforeAll, afterAll } from "vitest";
import { prisma } from "@/lib/prisma";

vi.mock("next-auth", () => ({ getServerSession: vi.fn() }));

import { getServerSession } from "next-auth";
import { requestAccountDeletion } from "@/app/actions/privacy";

const mockedGetServerSession = getServerSession as unknown as ReturnType<typeof vi.fn>;

describe("requestAccountDeletion", () => {
  let userId: string;

  beforeAll(async () => {
    await prisma.user.deleteMany({ where: { email: "dph-vitest-deletion@example.com" } });
    const user = await prisma.user.create({
      data: {
        memberId: "DPHVITESTDEL1",
        name: "Deletion Test",
        email: "dph-vitest-deletion@example.com",
        mobile: "9622222208",
        passwordHash: "x",
        role: "MEMBER",
        status: "ACTIVE",
      },
    });
    userId = user.id;
    mockedGetServerSession.mockResolvedValue({ user: { id: userId, role: "MEMBER" } });
  });

  afterAll(async () => {
    await prisma.supportTicket.deleteMany({ where: { userId } });
    await prisma.user.deleteMany({ where: { id: userId } });
    await prisma.$disconnect();
  });

  it("creates a deletion-request ticket", async () => {
    const result = await requestAccountDeletion("I don't need this account anymore.");
    expect(result.ok).toBe(true);

    const ticket = await prisma.supportTicket.findFirstOrThrow({ where: { userId } });
    expect(ticket.subject).toBe("Account deletion request");
    expect(ticket.status).toBe("OPEN");
  });

  it("refuses a second request while one is already pending", async () => {
    const result = await requestAccountDeletion("Trying again.");
    expect(result.ok).toBe(false);

    const tickets = await prisma.supportTicket.findMany({ where: { userId } });
    expect(tickets).toHaveLength(1);
  });
});
