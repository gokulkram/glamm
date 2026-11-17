import { describe, it, expect, vi, beforeAll, afterAll } from "vitest";
import { prisma } from "@/lib/prisma";

vi.mock("next-auth", () => ({ getServerSession: vi.fn() }));

import { getServerSession } from "next-auth";
import { createSupportTicket, addTicketResponse, setTicketStatus } from "@/app/actions/support";

const mockedGetServerSession = getServerSession as unknown as ReturnType<typeof vi.fn>;

function fd(obj: Record<string, string>) {
  const f = new FormData();
  for (const [k, v] of Object.entries(obj)) f.set(k, v);
  return f;
}

function redirectPath(error: unknown): string | null {
  const digest = (error as { digest?: string })?.digest ?? "";
  const match = digest.match(/\/(dashboard|login)[^;]*/i);
  return match ? match[0] : null;
}

describe("support ticket actions", () => {
  let adminId: string;
  let ownerId: string;
  let strangerId: string;
  let ticketId: string;

  beforeAll(async () => {
    const admin = await prisma.user.findUniqueOrThrow({ where: { memberId: "ADMIN0001" } });
    adminId = admin.id;

    await prisma.user.deleteMany({ where: { email: { contains: "dph-vitest-support" } } });
    const owner = await prisma.user.create({
      data: {
        memberId: "DPHVITESTSUP1",
        name: "Support Owner",
        email: "dph-vitest-support-owner@example.com",
        mobile: "9622222206",
        passwordHash: "x",
        role: "MEMBER",
        status: "ACTIVE",
      },
    });
    ownerId = owner.id;

    const stranger = await prisma.user.create({
      data: {
        memberId: "DPHVITESTSUP2",
        name: "Support Stranger",
        email: "dph-vitest-support-stranger@example.com",
        mobile: "9622222207",
        passwordHash: "x",
        role: "MEMBER",
        status: "ACTIVE",
      },
    });
    strangerId = stranger.id;
  });

  afterAll(async () => {
    await prisma.adminAuditLog.deleteMany({ where: { targetType: "SupportTicket" } });
    await prisma.ticketResponse.deleteMany({ where: { ticketId } });
    await prisma.supportTicket.deleteMany({ where: { id: ticketId } });
    await prisma.user.deleteMany({ where: { id: { in: [ownerId, strangerId] } } });
    await prisma.$disconnect();
  });

  it("creates a ticket for the logged-in user", async () => {
    mockedGetServerSession.mockResolvedValue({ user: { id: ownerId, role: "MEMBER" } });
    const result = await createSupportTicket(
      fd({ subject: "Test ticket", message: "Something needs attention here." }),
    );
    expect(result.ok).toBe(true);
    expect(result.ticketId).toBeTruthy();
    ticketId = result.ticketId!;

    const ticket = await prisma.supportTicket.findUniqueOrThrow({ where: { id: ticketId } });
    expect(ticket.status).toBe("OPEN");
    expect(ticket.userId).toBe(ownerId);
  });

  it("rejects a reply from someone who is neither the owner nor an admin", async () => {
    mockedGetServerSession.mockResolvedValue({ user: { id: strangerId, role: "MEMBER" } });
    const result = await addTicketResponse(ticketId, fd({ message: "I shouldn't be able to do this." }));
    expect(result.ok).toBe(false);

    const responses = await prisma.ticketResponse.findMany({ where: { ticketId } });
    expect(responses).toHaveLength(0);
  });

  it("allows the owner to reply", async () => {
    mockedGetServerSession.mockResolvedValue({ user: { id: ownerId, role: "MEMBER" } });
    const result = await addTicketResponse(ticketId, fd({ message: "Following up on my own ticket." }));
    expect(result.ok).toBe(true);

    const responses = await prisma.ticketResponse.findMany({ where: { ticketId } });
    expect(responses).toHaveLength(1);
  });

  it("allows an admin to reply, which moves status to IN_PROGRESS", async () => {
    mockedGetServerSession.mockResolvedValue({ user: { id: adminId, role: "SUPER_ADMIN" } });
    const result = await addTicketResponse(ticketId, fd({ message: "We're looking into this." }));
    expect(result.ok).toBe(true);

    const ticket = await prisma.supportTicket.findUniqueOrThrow({ where: { id: ticketId } });
    expect(ticket.status).toBe("IN_PROGRESS");
  });

  it("rejects a non-admin trying to change ticket status", async () => {
    mockedGetServerSession.mockResolvedValue({ user: { id: ownerId, role: "MEMBER" } });
    let path: string | null = null;
    try {
      await setTicketStatus(ticketId, "CLOSED");
    } catch (e) {
      path = redirectPath(e);
    }
    expect(path).toBe("/dashboard");

    const ticket = await prisma.supportTicket.findUniqueOrThrow({ where: { id: ticketId } });
    expect(ticket.status).toBe("IN_PROGRESS");
  });

  it("lets an admin resolve the ticket and logs the action", async () => {
    mockedGetServerSession.mockResolvedValue({ user: { id: adminId, role: "SUPER_ADMIN" } });
    const result = await setTicketStatus(ticketId, "RESOLVED");
    expect(result.ok).toBe(true);

    const ticket = await prisma.supportTicket.findUniqueOrThrow({ where: { id: ticketId } });
    expect(ticket.status).toBe("RESOLVED");

    const log = await prisma.adminAuditLog.findFirst({
      where: { targetId: ticketId, action: "SET_TICKET_STATUS" },
    });
    expect(log?.actorId).toBe(adminId);
  });
});
