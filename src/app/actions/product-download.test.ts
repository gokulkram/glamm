import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";

vi.mock("next-auth", () => ({ getServerSession: vi.fn() }));

import { getServerSession } from "next-auth";
import { prisma } from "@/lib/prisma";
import { prepareProductDownload } from "@/app/actions/product-download";
import { getPendingDownloads } from "@/lib/pending-downloads";

const mockedGetServerSession = getServerSession as unknown as ReturnType<typeof vi.fn>;
const EMAIL = "dph-vitest-product-step@example.com";
const SLUG = "dph-vitest-product-step";

describe("free product step after a paid registration", () => {
  let userId: string;
  let paidOrderId: string;
  let unpaidOrderId: string;
  let productId: string;

  async function cleanup() {
    const users = await prisma.user.findMany({ where: { email: EMAIL }, select: { id: true } });
    const ids = users.map((u) => u.id);
    await prisma.downloadEntitlement.deleteMany({ where: { userId: { in: ids } } });
    await prisma.order.deleteMany({ where: { userId: { in: ids } } });
    await prisma.user.deleteMany({ where: { id: { in: ids } } });
    await prisma.product.deleteMany({ where: { slug: SLUG } });
  }

  beforeAll(async () => {
    await cleanup();
    const user = await prisma.user.create({
      data: { memberId: "DPHVITESTPST", name: "Product Step", email: EMAIL, mobile: "9700000091", passwordHash: "x", role: "MEMBER", status: "ACTIVE" },
    });
    userId = user.id;
    const mk = (status: "PAID" | "CREATED") =>
      prisma.order.create({
        data: { orderNumber: `ORD-VITEST-PST-${status}-${Date.now()}`, userId, amount: 300, purpose: "REGISTRATION_DIRECT", status },
      });
    paidOrderId = (await mk("PAID")).id;
    unpaidOrderId = (await mk("CREATED")).id;
    const category = await prisma.productCategory.findFirstOrThrow();
    const product = await prisma.product.create({
      data: { name: "Vitest Product", slug: SLUG, description: "x", categoryId: category.id, price: 100, fileFormat: "PDF", fileSizeBytes: 1, isPublished: true },
    });
    productId = product.id;
    mockedGetServerSession.mockResolvedValue({ user: { id: userId, role: "MEMBER" } });
  });

  afterAll(async () => {
    await cleanup();
    await prisma.$disconnect();
  });

  it("shows a pending download for a paid registration with no product yet", async () => {
    const pending = await getPendingDownloads(userId);
    expect(pending.map((p) => p.orderId)).toEqual([paidOrderId]);
    expect(pending[0]!.productName).toBeNull();
  });

  it("refuses an unpaid order and someone else's order", async () => {
    expect(await prepareProductDownload(unpaidOrderId, productId)).toEqual({ ok: false, error: "This order isn't paid yet." });
    mockedGetServerSession.mockResolvedValueOnce({ user: { id: "someone-else", role: "MEMBER" } });
    expect(await prepareProductDownload(paidOrderId, productId)).toEqual({ ok: false, error: "Order not found." });
  });

  it("picks the product, returns a token, and keeps the reminder until it's downloaded", async () => {
    const res = await prepareProductDownload(paidOrderId, productId);
    expect(res.ok).toBe(true);
    const pending = await getPendingDownloads(userId);
    expect(pending[0]!.productName).toBe("Vitest Product");

    await prisma.downloadEntitlement.update({ where: { orderId: paidOrderId }, data: { downloadsUsed: 1 } });
    expect(await getPendingDownloads(userId)).toEqual([]);
    expect(await prepareProductDownload(paidOrderId, productId)).toEqual({
      ok: false,
      error: "You've already used the download for this order.",
    });
  });
});
