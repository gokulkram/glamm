import { describe, it, expect, vi, beforeAll, afterAll } from "vitest";
import { access } from "fs/promises";
import path from "path";
import { prisma } from "@/lib/prisma";
import { readPrivateFile, deletePrivateFile } from "@/lib/storage";
import { deleteProductCoverImage } from "@/lib/public-storage";

vi.mock("next-auth", () => ({ getServerSession: vi.fn() }));

import { getServerSession } from "next-auth";
import { createProduct, updateProduct, togglePublish, selectProductForOrder } from "@/app/actions/products";
import { initialProductActionState } from "@/lib/products/types";

const mockedGetServerSession = getServerSession as unknown as ReturnType<typeof vi.fn>;

function fd(obj: Record<string, string>, file?: File, coverImage?: File) {
  const f = new FormData();
  for (const [k, v] of Object.entries(obj)) f.set(k, v);
  if (file) f.set("file", file);
  if (coverImage) f.set("coverImage", coverImage);
  return f;
}

async function fileExists(publicUrlPath: string) {
  const abs = path.resolve(process.cwd(), "public", publicUrlPath.replace(/^\//, ""));
  try {
    await access(abs);
    return true;
  } catch {
    return false;
  }
}

function redirectPath(error: unknown): string | null {
  const digest = (error as { digest?: string })?.digest ?? "";
  const msg = (error as Error)?.message ?? "";
  const match = (digest + " " + msg).match(/\/(orders|admin|dashboard)[^;\s]*/i);
  return match ? match[0] : null;
}

const SLUG = "vitest-test-ebook";
const COVER_SLUG = "vitest-test-ebook-cover";

describe("product catalog + entitlement actions", () => {
  let adminId: string;
  let customerId: string;
  let categoryId: string;
  let productId: string;
  let storageKey: string;
  let orderId: string;
  let coverProductStorageKey: string;
  let savedCoverImageUrls: string[] = [];

  beforeAll(async () => {
    await prisma.downloadEntitlement.deleteMany({ where: { product: { slug: SLUG } } });
    await prisma.productFile.deleteMany({ where: { product: { slug: SLUG } } });
    await prisma.product.deleteMany({ where: { slug: SLUG } });
    await prisma.productFile.deleteMany({ where: { product: { slug: COVER_SLUG } } });
    await prisma.product.deleteMany({ where: { slug: COVER_SLUG } });
    await prisma.order.deleteMany({ where: { user: { email: { contains: "dph-vitest-products" } } } });
    await prisma.user.deleteMany({ where: { email: { contains: "dph-vitest-products" } } });

    const category = await prisma.productCategory.findFirstOrThrow();
    categoryId = category.id;

    const admin = await prisma.user.findUniqueOrThrow({ where: { memberId: "ADMIN0001" } });
    adminId = admin.id;

    const customer = await prisma.user.create({
      data: {
        memberId: "DPHVITESTPRD",
        name: "Vitest Customer",
        email: "dph-vitest-products-customer@example.com",
        mobile: "9700000099",
        passwordHash: "x",
        role: "CUSTOMER",
        status: "ACTIVE",
      },
    });
    customerId = customer.id;
  });

  afterAll(async () => {
    if (storageKey) await deletePrivateFile(storageKey);
    if (coverProductStorageKey) await deletePrivateFile(coverProductStorageKey);
    for (const url of savedCoverImageUrls) await deleteProductCoverImage(url);
    await prisma.downloadEntitlement.deleteMany({ where: { product: { slug: SLUG } } });
    await prisma.productFile.deleteMany({ where: { product: { slug: SLUG } } });
    await prisma.order.deleteMany({ where: { userId: customerId } });
    await prisma.product.deleteMany({ where: { slug: SLUG } });
    await prisma.productFile.deleteMany({ where: { product: { slug: COVER_SLUG } } });
    await prisma.product.deleteMany({ where: { slug: COVER_SLUG } });
    await prisma.user.deleteMany({ where: { id: customerId } });
    await prisma.$disconnect();
  });

  it("rejects product creation from a non-admin session", async () => {
    mockedGetServerSession.mockResolvedValueOnce({
      user: { id: customerId, role: "CUSTOMER", status: "ACTIVE" },
    });
    let path: string | null = null;
    try {
      await createProduct(initialProductActionState, fd({}));
    } catch (e) {
      path = redirectPath(e);
    }
    expect(path).toBe("/dashboard");
  });

  it("creates a product with an uploaded file, stored privately", async () => {
    mockedGetServerSession.mockResolvedValue({
      user: { id: adminId, role: "SUPER_ADMIN", status: "ACTIVE" },
    });

    const file = new File(["hello world, this is the test ebook contents"], "test-ebook.txt", {
      type: "text/plain",
    });

    let path: string | null = null;
    try {
      await createProduct(
        initialProductActionState,
        fd(
          {
            name: "Vitest Test Ebook",
            slug: SLUG,
            categoryId,
            description: "A product created by the automated test suite.",
            price: "99.00",
            fileFormat: "TXT",
            isPublished: "on",
          },
          file,
        ),
      );
    } catch (e) {
      path = redirectPath(e);
    }
    expect(path).toBe("/admin/products/all");

    const product = await prisma.product.findUnique({
      where: { slug: SLUG },
      include: { files: true },
    });
    expect(product).toBeTruthy();
    expect(product?.isPublished).toBe(true);
    expect(product?.files).toHaveLength(1);
    expect(product?.coverImageUrl).toBeNull(); // No cover image was uploaded for this one.

    productId = product!.id;
    storageKey = product!.files[0]!.storageKey;

    const stored = await readPrivateFile(storageKey);
    expect(stored.toString()).toContain("hello world, this is the test ebook contents");
  });

  it("replaces the product file on update, deleting the old one", async () => {
    mockedGetServerSession.mockResolvedValue({
      user: { id: adminId, role: "SUPER_ADMIN", status: "ACTIVE" },
    });

    const oldStorageKey = storageKey;
    const newFile = new File(["replacement ebook contents"], "replacement.txt", { type: "text/plain" });

    await updateProduct(
      productId,
      initialProductActionState,
      fd(
        {
          name: "Vitest Test Ebook",
          slug: SLUG,
          categoryId,
          description: "A product created by the automated test suite.",
          price: "99.00",
          fileFormat: "TXT",
          isPublished: "on",
        },
        newFile,
      ),
    ).catch(() => {}); // redirect() throws by design.

    const product = await prisma.product.findUniqueOrThrow({ where: { id: productId }, include: { files: true } });
    expect(product.files).toHaveLength(1);
    storageKey = product.files[0]!.storageKey;
    expect(storageKey).not.toBe(oldStorageKey);

    const stored = await readPrivateFile(storageKey);
    expect(stored.toString()).toContain("replacement ebook contents");
    await expect(readPrivateFile(oldStorageKey)).rejects.toThrow(); // old file was deleted.
  });

  it("saves an uploaded cover photo and serves it from public/product-covers", async () => {
    mockedGetServerSession.mockResolvedValue({
      user: { id: adminId, role: "SUPER_ADMIN", status: "ACTIVE" },
    });

    const file = new File(["cover test ebook contents"], "cover-test-ebook.txt", { type: "text/plain" });
    const cover = new File(["fake-jpeg-bytes"], "cover.jpg", { type: "image/jpeg" });

    await createProduct(
      initialProductActionState,
      fd(
        {
          name: "Vitest Cover Ebook",
          slug: COVER_SLUG,
          categoryId,
          description: "A product created to test cover-photo upload.",
          price: "49.00",
          fileFormat: "TXT",
        },
        file,
        cover,
      ),
    ).catch(() => {}); // redirect() throws by design — the assertions below are what matter.

    const product = await prisma.product.findUniqueOrThrow({
      where: { slug: COVER_SLUG },
      include: { files: true },
    });
    coverProductStorageKey = product.files[0]!.storageKey;

    expect(product.coverImageUrl).toMatch(/^\/product-covers\/.+\.jpg$/);
    savedCoverImageUrls.push(product.coverImageUrl!);
    expect(await fileExists(product.coverImageUrl!)).toBe(true);

    // Uploading a new cover on update replaces the file and deletes the old one.
    const newCover = new File(["fake-png-bytes"], "new-cover.png", { type: "image/png" });
    const oldCoverUrl = product.coverImageUrl!;
    await updateProduct(
      product.id,
      initialProductActionState,
      fd(
        {
          name: "Vitest Cover Ebook",
          slug: COVER_SLUG,
          categoryId,
          description: "A product created to test cover-photo upload.",
          price: "49.00",
          fileFormat: "TXT",
        },
        undefined,
        newCover,
      ),
    ).catch(() => {});

    const updated = await prisma.product.findUniqueOrThrow({ where: { id: product.id } });
    expect(updated.coverImageUrl).toMatch(/^\/product-covers\/.+\.png$/);
    expect(updated.coverImageUrl).not.toBe(oldCoverUrl);
    savedCoverImageUrls.push(updated.coverImageUrl!);
    expect(await fileExists(updated.coverImageUrl!)).toBe(true);
    expect(await fileExists(oldCoverUrl)).toBe(false); // old cover file was deleted.
  });

  it("rejects an upload with a disallowed file extension", async () => {
    mockedGetServerSession.mockResolvedValue({
      user: { id: adminId, role: "SUPER_ADMIN" },
    });

    const badFile = new File(["MZ fake exe contents"], "totally-safe.exe", {
      type: "application/pdf",
    });

    const result = await createProduct(
      initialProductActionState,
      fd(
        {
          name: "Should Not Be Created",
          slug: "vitest-should-not-exist",
          categoryId,
          description: "This upload should be rejected before any DB write.",
          price: "10.00",
          fileFormat: "EXE",
        },
        badFile,
      ),
    );

    expect(result.status).toBe("error");
    const product = await prisma.product.findUnique({ where: { slug: "vitest-should-not-exist" } });
    expect(product).toBeNull();
  });

  it("toggles publish state", async () => {
    mockedGetServerSession.mockResolvedValue({
      user: { id: adminId, role: "SUPER_ADMIN", status: "ACTIVE" },
    });
    await togglePublish(productId);
    const product = await prisma.product.findUniqueOrThrow({ where: { id: productId } });
    expect(product.isPublished).toBe(false);

    await togglePublish(productId);
    const republished = await prisma.product.findUniqueOrThrow({ where: { id: productId } });
    expect(republished.isPublished).toBe(true);
  });

  it("creates a download entitlement when a customer selects the product for a PAID order", async () => {
    const order = await prisma.order.create({
      data: {
        orderNumber: `ORD-VITEST-${Date.now()}`,
        userId: customerId,
        amount: 200,
        purpose: "REGISTRATION_DIRECT",
        status: "PAID",
      },
    });
    orderId = order.id;

    mockedGetServerSession.mockResolvedValue({
      user: { id: customerId, role: "CUSTOMER", status: "ACTIVE" },
    });

    let path: string | null = null;
    try {
      await selectProductForOrder(orderId, productId);
    } catch (e) {
      path = redirectPath(e);
    }
    expect(path).toBe(`/orders/${orderId}`);

    const entitlement = await prisma.downloadEntitlement.findUnique({ where: { orderId } });
    expect(entitlement?.productId).toBe(productId);
    expect(entitlement?.maxDownloads).toBe(1);
    expect(entitlement?.downloadsUsed).toBe(0);
  });

  it("rejects a second product selection for the same order", async () => {
    mockedGetServerSession.mockResolvedValue({
      user: { id: customerId, role: "CUSTOMER", status: "ACTIVE" },
    });
    const result = await selectProductForOrder(orderId, productId);
    expect(result.ok).toBe(false);
  });
});
