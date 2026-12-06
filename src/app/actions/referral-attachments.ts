"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { validateUploadedFile } from "@/lib/upload-validation";
import { generatePhotoFilename, saveReferralAttachment, deleteReferralAttachment } from "@/lib/public-storage";
import { MAX_REFERRAL_ATTACHMENTS, getActiveReferralAttachments } from "@/lib/referral-attachments";
import type { ReferralAttachmentActionState } from "@/lib/referral-attachment-action-state";

async function requireAdminSession() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/announcements");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");
  return session;
}

const attachmentSchema = z.object({
  title: z.string().trim().min(2, "Enter a title.").max(150),
});

export async function createReferralAttachmentAction(
  _prevState: ReferralAttachmentActionState,
  formData: FormData,
): Promise<ReferralAttachmentActionState> {
  const session = await requireAdminSession();

  const existingCount = await prisma.referralAttachment.count();
  if (existingCount >= MAX_REFERRAL_ATTACHMENTS) {
    return {
      status: "error",
      error: `Maximum ${MAX_REFERRAL_ATTACHMENTS} attachments — delete one before adding another.`,
    };
  }

  const parsed = attachmentSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    return { status: "error", error: "Please fix the errors below.", fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { status: "error", error: "Select a document to upload." };
  }
  const fileError = validateUploadedFile(file);
  if (fileError) return { status: "error", error: fileError };

  const filename = generatePhotoFilename(file.name);
  const buffer = Buffer.from(await file.arrayBuffer());
  const fileUrl = await saveReferralAttachment(filename, buffer);

  await prisma.referralAttachment.create({
    data: {
      title: parsed.data.title,
      fileUrl,
      fileName: file.name,
      createdById: session.user.id,
    },
  });

  revalidatePath("/admin/announcements");
  return { status: "success" };
}

export async function deleteReferralAttachmentAction(id: string): Promise<{ ok: true } | { ok: false; error: string }> {
  await requireAdminSession();

  const existing = await prisma.referralAttachment.findUnique({ where: { id } });
  if (!existing) return { ok: false, error: "Not found." };

  await deleteReferralAttachment(existing.fileUrl);
  await prisma.referralAttachment.delete({ where: { id } });

  revalidatePath("/admin/announcements");
  return { ok: true };
}

export async function getActiveReferralAttachmentsAction() {
  return getActiveReferralAttachments();
}
