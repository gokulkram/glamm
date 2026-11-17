import { describe, it, expect, vi, beforeAll, afterAll } from "vitest";
import { NextRequest } from "next/server";
import type { AccountStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { placeAsNewRoot, placeUnderSponsor } from "@/lib/tree/placement";

vi.mock("next-auth", () => ({ getServerSession: vi.fn() }));

import { getServerSession } from "next-auth";
import { GET } from "@/app/api/tree/node/route";

const mockedGetServerSession = getServerSession as unknown as ReturnType<typeof vi.fn>;
const EMAIL_FILTER = "dph-vitest-treeapi";

function makeRequest(query: string) {
  return new NextRequest(`http://localhost:3000/api/tree/node${query}`);
}

async function makeUser(memberId: string, email: string, status: AccountStatus = "ACTIVE") {
  return prisma.user.create({
    data: {
      memberId,
      name: `Name ${memberId}`,
      email,
      mobile: `98${memberId.slice(-8).padStart(8, "0")}`,
      passwordHash: "x",
      role: "MEMBER",
      status,
    },
  });
}

describe("GET /api/tree/node — authorization", () => {
  let rootAUserId: string;
  let childA1UserId: string;
  let rootBUserId: string;
  let rootBPlacementId: string;

  beforeAll(async () => {
    await prisma.treePlacement.deleteMany({ where: { user: { email: { contains: EMAIL_FILTER } } } });
    await prisma.user.deleteMany({ where: { email: { contains: EMAIL_FILTER } } });

    const rootA = await makeUser("DPHTAPIROOTA", `${EMAIL_FILTER}-rootA@example.com`);
    rootAUserId = rootA.id;
    await placeAsNewRoot(rootA.id);

    const childA1 = await makeUser("DPHTAPICHA1", `${EMAIL_FILTER}-childA1@example.com`);
    childA1UserId = childA1.id;
    await placeUnderSponsor(childA1.id, rootAUserId);

    const rootB = await makeUser("DPHTAPIROOTB", `${EMAIL_FILTER}-rootB@example.com`);
    rootBUserId = rootB.id;
    const rootBPlacement = await placeAsNewRoot(rootB.id);
    rootBPlacementId = rootBPlacement.id;
  });

  afterAll(async () => {
    await prisma.treePlacement.deleteMany({ where: { user: { email: { contains: EMAIL_FILTER } } } });
    await prisma.user.deleteMany({ where: { email: { contains: EMAIL_FILTER } } });
    await prisma.$disconnect();
  });

  it("requires authentication", async () => {
    mockedGetServerSession.mockResolvedValueOnce(null);
    const res = await GET(makeRequest(""));
    expect(res.status).toBe(401);
  });

  it("lets a member view their own root and children", async () => {
    mockedGetServerSession.mockResolvedValue({ user: { id: rootAUserId, role: "MEMBER" } });
    const res = await GET(makeRequest(""));
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.node.memberId).toBe("DPHTAPIROOTA");
    expect(data.children.map((c: { memberId: string }) => c.memberId)).toContain("DPHTAPICHA1");
  });

  it("rejects a member trying to view another member's unrelated subtree", async () => {
    mockedGetServerSession.mockResolvedValue({ user: { id: rootAUserId, role: "MEMBER" } });
    const res = await GET(makeRequest(`?nodeId=${rootBPlacementId}`));
    expect(res.status).toBe(403);
  });

  it("rejects a member's search for a Member ID outside their own subtree", async () => {
    mockedGetServerSession.mockResolvedValue({ user: { id: rootAUserId, role: "MEMBER" } });
    const res = await GET(makeRequest("?search=DPHTAPIROOTB"));
    expect(res.status).toBe(403);
  });

  it("lets a member view a descendant within their own subtree via search", async () => {
    mockedGetServerSession.mockResolvedValue({ user: { id: rootAUserId, role: "MEMBER" } });
    const res = await GET(makeRequest("?search=DPHTAPICHA1"));
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.node.memberId).toBe("DPHTAPICHA1");
  });

  it("lets SUPER_ADMIN view any member's subtree", async () => {
    mockedGetServerSession.mockResolvedValue({ user: { id: rootAUserId, role: "SUPER_ADMIN" } });
    const res = await GET(makeRequest(`?nodeId=${rootBPlacementId}`));
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.node.memberId).toBe("DPHTAPIROOTB");
  });

  it("masks other members' names but not the viewer's own", async () => {
    mockedGetServerSession.mockResolvedValue({ user: { id: rootAUserId, role: "MEMBER" } });
    const res = await GET(makeRequest(""));
    const data = await res.json();
    expect(data.node.displayName).toBe("Name DPHTAPIROOTA");
    const child = data.children.find((c: { memberId: string }) => c.memberId === "DPHTAPICHA1");
    expect(child.displayName).not.toBe("Name DPHTAPICHA1");
    expect(child.displayName.startsWith("Name")).toBe(true);
  });
});
