"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { validateProfilePhoto } from "@/lib/upload-validation";
import { generatePhotoFilename, saveAnnouncementImage, deleteAnnouncementImage } from "@/lib/public-storage";
import { createAnnouncement, deleteAnnouncement } from "@/lib/announcements";
import type { AnnouncementActionState } from "@/lib/announcement-action-state";

async function requireAdminSession() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/announcements");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");
  return session;
}

const announcementSchema = z.object({
  caption: z.string().trim().max(500).optional().or(z.literal("")),
  audience: z.enum(["ALL_MEMBERS", "CRICKET_TEAM_MEMBERS", "BLOOD_DONORS"]),
  days: z.coerce.number().int().min(1, "Enter how many days this should stay visible.").max(365),
});

export async function createAnnouncementAction(
  _prevState: AnnouncementActionState,
  formData: FormData,
): Promise<AnnouncementActionState> {
  const session = await requireAdminSession();

  const parsed = announcementSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    return { status: "error", error: "Please fix the errors below.", fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const image = formData.get("image");
  if (!(image instanceof File) || image.size === 0) {
    return { status: "error", error: "Select an image to upload." };
  }
  const imageError = validateProfilePhoto(image);
  if (imageError) return { status: "error", error: imageError };

  const filename = generatePhotoFilename(image.name);
  const buffer = Buffer.from(await image.arrayBuffer());
  const imageUrl = await saveAnnouncementImage(filename, buffer);

  await createAnnouncement(session.user.id, {
    imageUrl,
    caption: parsed.data.caption || null,
    audience: parsed.data.audience,
    days: parsed.data.days,
  });

  revalidatePath("/admin/announcements");
  revalidatePath("/dashboard/announcements");
  return { status: "success" };
}

export async function deleteAnnouncementAction(id: string): Promise<{ ok: true } | { ok: false; error: string }> {
  await requireAdminSession();

  const existing = await prisma.announcement.findUnique({ where: { id } });
  if (!existing) return { ok: false, error: "Not found." };

  await deleteAnnouncementImage(existing.imageUrl);
  await deleteAnnouncement(id);

  revalidatePath("/admin/announcements");
  revalidatePath("/dashboard/announcements");
  return { ok: true };
}
