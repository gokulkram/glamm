"use server";

import { revalidatePath } from "next/cache";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { validateUploadedFile } from "@/lib/upload-validation";
import { generateStorageKey, savePrivateFile } from "@/lib/storage";

export async function uploadOwnDocument(formData: FormData): Promise<{ ok: boolean; error?: string }> {
  const session = await getServerSession(authOptions);
  if (!session) return { ok: false, error: "You must be logged in." };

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
      userId: session.user.id,
      documentType,
      storageKey,
      originalFileName: file.name,
      uploadedById: session.user.id,
    },
  });

  revalidatePath("/dashboard/profile");
  return { ok: true };
}
