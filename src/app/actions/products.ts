"use server";

import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generateStorageKey, savePrivateFile, deletePrivateFile } from "@/lib/storage";
import { validateUploadedFile, validateProfilePhoto } from "@/lib/upload-validation";
import { generatePhotoFilename, saveProductCoverImage, deleteProductCoverImage } from "@/lib/public-storage";
import { productSchema } from "@/lib/products/schemas";
import type { ProductActionState } from "@/lib/products/types";

/** Reads an optional cover-image file from the form and saves it, if present. Returns undefined if no file was chosen. */
async function processCoverImage(formData: FormData): Promise<{ url?: string } | { error: string }> {
  const coverImage = formData.get("coverImage");
  if (!(coverImage instanceof File) || coverImage.size === 0) return {};

  const error = validateProfilePhoto(coverImage);
  if (error) return { error };

  const filename = generatePhotoFilename(coverImage.name);
  const buffer = Buffer.from(await coverImage.arrayBuffer());
  const url = await saveProductCoverImage(filename, buffer);
  return { url };
}

async function requireAdminSession() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/products");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");
  return session;
}

function formToObject(formData: FormData) {
  const obj: Record<string, string> = {};
  for (const [key, value] of formData.entries()) {
    if (typeof value === "string") obj[key] = value;
  }
  return obj;
}

export async function createProduct(
  _prevState: ProductActionState,
  formData: FormData,
): Promise<ProductActionState> {
  await requireAdminSession();

  const parsed = productSchema.safeParse(formToObject(formData));
  if (!parsed.success) {
    return {
      status: "error",
      error: "Please fix the errors below.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { status: "error", error: "Attach the digital product file." };
  }

  const uploadError = validateUploadedFile(file);
  if (uploadError) {
    return { status: "error", error: uploadError };
  }

  const coverResult = await processCoverImage(formData);
  if ("error" in coverResult) {
    return { status: "error", error: coverResult.error };
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const storageKey = generateStorageKey(file.name);
  await savePrivateFile(storageKey, buffer);

  try {
    await prisma.product.create({
      data: {
        ...parsed.data,
        coverImageUrl: coverResult.url,
        fileSizeBytes: file.size,
        files: {
          create: {
            storageKey,
            originalFileName: file.name,
            mimeType: file.type || "application/octet-stream",
            sizeBytes: file.size,
          },
        },
      },
    });
  } catch (error) {
    if (
      error instanceof Error &&
      "code" in error &&
      (error as { code?: string }).code === "P2002"
    ) {
      return { status: "error", error: "A product with this slug already exists." };
    }
    throw error;
  }

  redirect("/admin/products/all");
}

export async function updateProduct(
  productId: string,
  _prevState: ProductActionState,
  formData: FormData,
): Promise<ProductActionState> {
  await requireAdminSession();

  const parsed = productSchema.safeParse(formToObject(formData));
  if (!parsed.success) {
    return {
      status: "error",
      error: "Please fix the errors below.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const coverResult = await processCoverImage(formData);
  if ("error" in coverResult) {
    return { status: "error", error: coverResult.error };
  }

  const file = formData.get("file");
  const replacingFile = file instanceof File && file.size > 0;
  if (replacingFile) {
    const uploadError = validateUploadedFile(file);
    if (uploadError) return { status: "error", error: uploadError };
  }

  try {
    if (coverResult.url) {
      const existing = await prisma.product.findUnique({ where: { id: productId }, select: { coverImageUrl: true } });
      await deleteProductCoverImage(existing?.coverImageUrl);
    }

    if (replacingFile) {
      const existingFiles = await prisma.productFile.findMany({ where: { productId } });
      const buffer = Buffer.from(await file.arrayBuffer());
      const storageKey = generateStorageKey(file.name);
      await savePrivateFile(storageKey, buffer);

      await prisma.$transaction([
        prisma.productFile.deleteMany({ where: { productId } }),
        prisma.productFile.create({
          data: {
            productId,
            storageKey,
            originalFileName: file.name,
            mimeType: file.type || "application/octet-stream",
            sizeBytes: file.size,
          },
        }),
        prisma.product.update({ where: { id: productId }, data: { fileSizeBytes: file.size } }),
      ]);
      for (const old of existingFiles) await deletePrivateFile(old.storageKey);
    }

    await prisma.product.update({
      where: { id: productId },
      data: { ...parsed.data, ...(coverResult.url ? { coverImageUrl: coverResult.url } : {}) },
    });
  } catch (error) {
    if (
      error instanceof Error &&
      "code" in error &&
      (error as { code?: string }).code === "P2002"
    ) {
      return { status: "error", error: "A product with this slug already exists." };
    }
    throw error;
  }

  redirect("/admin/products/all");
}

export async function setDownloadEntitlementMaxDownloads(
  entitlementId: string,
  maxDownloads: number,
): Promise<{ ok: boolean; error?: string }> {
  await requireAdminSession();

  if (!Number.isInteger(maxDownloads) || maxDownloads < 0 || maxDownloads > 100) {
    return { ok: false, error: "Enter a whole number between 0 and 100." };
  }

  await prisma.downloadEntitlement.update({ where: { id: entitlementId }, data: { maxDownloads } });
  return { ok: true };
}

export async function togglePublish(productId: string): Promise<void> {
  await requireAdminSession();
  const product = await prisma.product.findUniqueOrThrow({ where: { id: productId } });
  await prisma.product.update({
    where: { id: productId },
    data: { isPublished: !product.isPublished },
  });
}

export async function selectProductForOrder(
  orderId: string,
  productId: string,
): Promise<{ ok: false; error: string }> {
  const session = await getServerSession(authOptions);
  if (!session) return { ok: false, error: "Log in to choose a product." };

  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order || order.userId !== session.user.id) {
    return { ok: false, error: "Order not found." };
  }
  if (order.status !== "PAID") {
    return { ok: false, error: "This order isn't marked as paid yet." };
  }

  const existingEntitlement = await prisma.downloadEntitlement.findUnique({ where: { orderId } });
  if (existingEntitlement) {
    return { ok: false, error: "A product has already been selected for this order." };
  }

  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product || !product.isPublished) {
    return { ok: false, error: "This product isn't available." };
  }

  await prisma.downloadEntitlement.create({
    data: { userId: session.user.id, orderId, productId, maxDownloads: 1 },
  });

  redirect(`/orders/${orderId}`);
}
