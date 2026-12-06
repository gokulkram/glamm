"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { validateProfilePhoto } from "@/lib/upload-validation";
import { generatePhotoFilename, savePlanImage, deletePlanImage } from "@/lib/public-storage";
import type { PlanActionState } from "@/lib/plan-action-state";

async function requireAdminSession() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/plans");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");
  return session;
}

const planSchema = z.object({
  title: z.string().trim().max(150).optional().or(z.literal("")),
});

export async function createPlanAction(
  _prevState: PlanActionState,
  formData: FormData,
): Promise<PlanActionState> {
  const session = await requireAdminSession();

  const parsed = planSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    return { status: "error", error: "Please fix the errors below.", fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const images = formData.getAll("images").filter((f): f is File => f instanceof File && f.size > 0);
  if (images.length === 0) {
    return { status: "error", error: "Select at least one image to upload." };
  }

  for (const image of images) {
    const imageError = validateProfilePhoto(image);
    if (imageError) return { status: "error", error: `${image.name}: ${imageError}` };
  }

  const imageUrls: string[] = [];
  for (const image of images) {
    const filename = generatePhotoFilename(image.name);
    const buffer = Buffer.from(await image.arrayBuffer());
    imageUrls.push(await savePlanImage(filename, buffer));
  }

  await prisma.plan.createMany({
    data: imageUrls.map((imageUrl) => ({
      imageUrl,
      title: parsed.data.title || null,
      createdById: session.user.id,
    })),
  });

  revalidatePath("/admin/plans");
  revalidatePath("/download");
  return { status: "success" };
}

export async function deletePlanAction(id: string): Promise<{ ok: true } | { ok: false; error: string }> {
  await requireAdminSession();

  const existing = await prisma.plan.findUnique({ where: { id } });
  if (!existing) return { ok: false, error: "Not found." };

  await deletePlanImage(existing.imageUrl);
  await prisma.plan.delete({ where: { id } });

  revalidatePath("/admin/plans");
  revalidatePath("/download");
  return { ok: true };
}
