"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { validateProfilePhoto } from "@/lib/upload-validation";
import { generatePhotoFilename, saveNewsEventImage, deleteNewsEventImage } from "@/lib/public-storage";
import type { NewsEventActionState } from "@/lib/news-events-action-state";

async function requireAdminSession() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/news-events");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");
  return session;
}

const newsEventSchema = z.object({
  title: z.string().trim().min(2, "Enter a title.").max(150),
  description: z.string().trim().min(2, "Enter a description.").max(3000),
  venue: z.string().trim().max(200).optional().or(z.literal("")),
  eventDate: z.string().optional().or(z.literal("")),
  eventTime: z.string().trim().max(50).optional().or(z.literal("")),
  isPublished: z.string().optional(),
});

/** Reads an optional image file from the form and saves it, if present. Returns undefined if no file was chosen. */
async function processImage(formData: FormData): Promise<{ url?: string } | { error: string }> {
  const image = formData.get("image");
  if (!(image instanceof File) || image.size === 0) return {};

  const error = validateProfilePhoto(image);
  if (error) return { error };

  const filename = generatePhotoFilename(image.name);
  const buffer = Buffer.from(await image.arrayBuffer());
  const url = await saveNewsEventImage(filename, buffer);
  return { url };
}

export async function createNewsEventAction(
  _prevState: NewsEventActionState,
  formData: FormData,
): Promise<NewsEventActionState> {
  const session = await requireAdminSession();

  const parsed = newsEventSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    return { status: "error", error: "Please fix the errors below.", fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const imageResult = await processImage(formData);
  if ("error" in imageResult) {
    return { status: "error", error: imageResult.error };
  }

  await prisma.newsEvent.create({
    data: {
      title: parsed.data.title,
      description: parsed.data.description,
      venue: parsed.data.venue || null,
      eventDate: parsed.data.eventDate ? new Date(parsed.data.eventDate) : null,
      eventTime: parsed.data.eventTime || null,
      imageUrl: imageResult.url ?? null,
      isPublished: parsed.data.isPublished === "on",
      createdById: session.user.id,
    },
  });

  revalidatePath("/admin/news-events");
  revalidatePath("/news-events");
  return { status: "success" };
}

export async function updateNewsEventAction(
  id: string,
  _prevState: NewsEventActionState,
  formData: FormData,
): Promise<NewsEventActionState> {
  await requireAdminSession();

  const parsed = newsEventSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    return { status: "error", error: "Please fix the errors below.", fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const existing = await prisma.newsEvent.findUnique({ where: { id } });
  if (!existing) return { status: "error", error: "Not found." };

  const imageResult = await processImage(formData);
  if ("error" in imageResult) {
    return { status: "error", error: imageResult.error };
  }
  if (imageResult.url) {
    await deleteNewsEventImage(existing.imageUrl);
  }

  await prisma.newsEvent.update({
    where: { id },
    data: {
      title: parsed.data.title,
      description: parsed.data.description,
      venue: parsed.data.venue || null,
      eventDate: parsed.data.eventDate ? new Date(parsed.data.eventDate) : null,
      eventTime: parsed.data.eventTime || null,
      isPublished: parsed.data.isPublished === "on",
      ...(imageResult.url ? { imageUrl: imageResult.url } : {}),
    },
  });

  revalidatePath("/admin/news-events");
  revalidatePath("/news-events");
  return { status: "success" };
}

export async function deleteNewsEventAction(id: string): Promise<{ ok: true } | { ok: false; error: string }> {
  await requireAdminSession();

  const existing = await prisma.newsEvent.findUnique({ where: { id } });
  if (!existing) return { ok: false, error: "Not found." };

  await deleteNewsEventImage(existing.imageUrl);
  await prisma.newsEvent.delete({ where: { id } });

  revalidatePath("/admin/news-events");
  revalidatePath("/news-events");
  return { ok: true };
}
