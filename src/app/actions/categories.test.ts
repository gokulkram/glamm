import { describe, it, expect, vi, beforeAll, afterAll } from "vitest";
import { prisma } from "@/lib/prisma";

vi.mock("next-auth", () => ({ getServerSession: vi.fn() }));

import { getServerSession } from "next-auth";
import { createCategory } from "@/app/actions/categories";

const mockedGetServerSession = getServerSession as unknown as ReturnType<typeof vi.fn>;
const SLUG = "vitest-test-category";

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

describe("createCategory", () => {
  let adminId: string;
  let memberId: string;

  beforeAll(async () => {
    const admin = await prisma.user.findUniqueOrThrow({ where: { memberId: "ADMIN0001" } });
    adminId = admin.id;

    await prisma.user.deleteMany({ where: { email: "dph-vitest-categories@example.com" } });
    const member = await prisma.user.create({
      data: {
        memberId: "DPHVITESTCAT1",
        name: "Categories Test",
        email: "dph-vitest-categories@example.com",
        mobile: "9622222205",
        passwordHash: "x",
        role: "MEMBER",
        status: "ACTIVE",
      },
    });
    memberId = member.id;

    await prisma.product.deleteMany({ where: { category: { slug: SLUG } } });
    await prisma.productCategory.deleteMany({ where: { slug: SLUG } });
  });

  afterAll(async () => {
    await prisma.adminAuditLog.deleteMany({ where: { targetType: "ProductCategory" } });
    await prisma.productCategory.deleteMany({ where: { slug: SLUG } });
    await prisma.user.deleteMany({ where: { id: memberId } });
    await prisma.$disconnect();
  });

  it("rejects a non-admin session", async () => {
    mockedGetServerSession.mockResolvedValue({ user: { id: memberId, role: "MEMBER" } });
    let path: string | null = null;
    try {
      await createCategory(fd({ name: "Test Category", slug: SLUG }));
    } catch (e) {
      path = redirectPath(e);
    }
    expect(path).toBe("/dashboard");

    const category = await prisma.productCategory.findUnique({ where: { slug: SLUG } });
    expect(category).toBeNull();
  });

  it("creates a category and logs the action", async () => {
    mockedGetServerSession.mockResolvedValue({ user: { id: adminId, role: "SUPER_ADMIN" } });
    const result = await createCategory(fd({ name: "Test Category", slug: SLUG, description: "A test." }));
    expect(result.ok).toBe(true);

    const category = await prisma.productCategory.findUniqueOrThrow({ where: { slug: SLUG } });
    expect(category.name).toBe("Test Category");

    const log = await prisma.adminAuditLog.findFirst({
      where: { targetId: category.id, action: "CREATE_CATEGORY" },
    });
    expect(log?.actorId).toBe(adminId);
  });

  it("rejects a duplicate slug", async () => {
    mockedGetServerSession.mockResolvedValue({ user: { id: adminId, role: "SUPER_ADMIN" } });
    const result = await createCategory(fd({ name: "Another Name", slug: SLUG }));
    expect(result.ok).toBe(false);
  });
});
