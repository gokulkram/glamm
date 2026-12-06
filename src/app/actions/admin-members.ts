"use server";

import { z } from "zod";
import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logAdminAction } from "@/lib/admin/audit";
import { notifySafely } from "@/lib/notifications";
import { DEFAULT_RESET_PASSWORD } from "@/lib/password-defaults";
import { sendMail } from "@/lib/mailer";
import { validateUploadedFile } from "@/lib/upload-validation";
import { generateStorageKey, savePrivateFile, deletePrivateFile } from "@/lib/storage";

type ActionResult = { ok: true } | { ok: false; error: string };

async function requireAdminSession() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/members");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");
  return session;
}

const memberDetailsSchema = z.object({
  // Same CAPITAL-letters rule as registration.
  name: z.string().trim().min(2, "Enter the member's full name.").max(100).transform((v) => v.toUpperCase()),
  email: z.string().trim().toLowerCase().email("Enter a valid email address."),
  mobile: z.string().trim().regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit mobile number."),
  city: z.string().trim().max(100).optional().or(z.literal("")),
});

export async function updateMemberDetailsAction(userId: string, formData: FormData): Promise<ActionResult> {
  const session = await requireAdminSession();

  const parsed = memberDetailsSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid details." };
  }

  const target = await prisma.user.findUnique({ where: { id: userId }, include: { profile: true } });
  if (!target) return { ok: false, error: "Member not found." };

  try {
    await prisma.user.update({
      where: { id: userId },
      data: { name: parsed.data.name, email: parsed.data.email, mobile: parsed.data.mobile },
    });
    if (target.profile) {
      await prisma.memberProfile.update({ where: { userId }, data: { city: parsed.data.city || null } });
    }
  } catch (error) {
    if (error instanceof Error && "code" in error && (error as { code?: string }).code === "P2002") {
      return { ok: false, error: "Another account already uses this email or mobile number." };
    }
    throw error;
  }

  await logAdminAction({
    actorId: session.user.id,
    action: "UPDATE_MEMBER_DETAILS",
    targetType: "User",
    targetId: userId,
    metadata: { name: parsed.data.name, email: parsed.data.email, mobile: parsed.data.mobile },
  });

  revalidatePath(`/admin/members/${userId}`);
  return { ok: true };
}

export async function resetMemberPasswordAction(userId: string): Promise<ActionResult> {
  const session = await requireAdminSession();

  const target = await prisma.user.findUnique({ where: { id: userId } });
  if (!target) return { ok: false, error: "Member not found." };
  if (target.role === "SUPER_ADMIN") {
    return { ok: false, error: "Cannot reset another admin's password here." };
  }

  const passwordHash = await bcrypt.hash(DEFAULT_RESET_PASSWORD, 12);
  await prisma.user.update({ where: { id: userId }, data: { passwordHash } });

  await logAdminAction({
    actorId: session.user.id,
    action: "ADMIN_RESET_MEMBER_PASSWORD",
    targetType: "User",
    targetId: userId,
  });

  await sendMail({
    to: target.email,
    subject: "Your password has been reset",
    text: `Hi ${target.name},\n\nAn administrator has reset your password. New password: ${DEFAULT_RESET_PASSWORD}\n\nPlease log in and change it from your profile.`,
    html: `<p>Hi ${target.name},</p><p>An administrator has reset your password.</p><p><strong>New password:</strong> ${DEFAULT_RESET_PASSWORD}</p><p>Please log in and change it from your profile.</p>`,
  });

  revalidatePath(`/admin/members/${userId}`);
  return { ok: true };
}

export async function uploadMemberDocumentAction(userId: string, formData: FormData): Promise<ActionResult> {
  const session = await requireAdminSession();

  const documentType = (formData.get("documentType") as string | null)?.trim();
  if (!documentType) return { ok: false, error: "Select a document type." };

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return { ok: false, error: "Choose a file to upload." };

  const error = validateUploadedFile(file);
  if (error) return { ok: false, error };

  const storageKey = generateStorageKey(file.name);
  const buffer = Buffer.from(await file.arrayBuffer());
  await savePrivateFile(storageKey, buffer);

  await prisma.memberDocument.create({
    data: {
      userId,
      documentType,
      storageKey,
      originalFileName: file.name,
      uploadedById: session.user.id,
    },
  });

  await logAdminAction({
    actorId: session.user.id,
    action: "UPLOAD_MEMBER_DOCUMENT",
    targetType: "User",
    targetId: userId,
    metadata: { documentType, fileName: file.name },
  });

  revalidatePath(`/admin/members/${userId}/documents`);
  return { ok: true };
}

export async function setMemberDocumentStatusAction(
  documentId: string,
  status: "PENDING" | "VERIFIED" | "REJECTED",
): Promise<ActionResult> {
  const session = await requireAdminSession();

  const doc = await prisma.memberDocument.findUnique({ where: { id: documentId } });
  if (!doc) return { ok: false, error: "Document not found." };

  await prisma.memberDocument.update({ where: { id: documentId }, data: { status } });

  await logAdminAction({
    actorId: session.user.id,
    action: "SET_MEMBER_DOCUMENT_STATUS",
    targetType: "MemberDocument",
    targetId: documentId,
    metadata: { status },
  });

  // Tell the member when their document is decided (not when it's put back to pending).
  if (status !== doc.status && status !== "PENDING") {
    const label = doc.documentType.replace(/_/g, " ").toLowerCase();
    await notifySafely(
      doc.userId,
      status === "VERIFIED" ? "Document verified" : "Document not accepted",
      status === "VERIFIED"
        ? `Your ${label} document has been verified.`
        : `Your ${label} document was not accepted. Please check My Profile → KYC and upload it again.`,
      "/dashboard/profile?tab=kyc",
    );
  }

  revalidatePath(`/admin/members/${doc.userId}/documents`);
  return { ok: true };
}

export async function deleteMemberDocumentAction(documentId: string): Promise<ActionResult> {
  const session = await requireAdminSession();

  const doc = await prisma.memberDocument.findUnique({ where: { id: documentId } });
  if (!doc) return { ok: false, error: "Document not found." };

  await deletePrivateFile(doc.storageKey);
  await prisma.memberDocument.delete({ where: { id: documentId } });

  await logAdminAction({
    actorId: session.user.id,
    action: "DELETE_MEMBER_DOCUMENT",
    targetType: "MemberDocument",
    targetId: documentId,
  });

  revalidatePath(`/admin/members/${doc.userId}/documents`);
  return { ok: true };
}
