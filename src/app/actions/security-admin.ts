"use server";

import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { createUserWithUniqueMemberId, isDuplicateAccountError } from "@/lib/registration/member-id";
import { runDatabaseBackup, restoreDatabaseBackup } from "@/lib/db-backup";
import { logAdminAction } from "@/lib/admin/audit";

async function requireAdminSession() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/security-administration");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");
  return session;
}

const subAdminSchema = z.object({
  name: z.string().trim().min(2).max(200),
  email: z.string().trim().email(),
  mobile: z.string().trim().min(10).max(15),
  password: z.string().min(8).max(100),
});

export async function createSubAdmin(
  formData: FormData,
): Promise<{ ok: boolean; error?: string; memberId?: string }> {
  const session = await requireAdminSession();

  const parsed = subAdminSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid details." };
  }

  const { name, email, mobile, password } = parsed.data;
  const passwordHash = await bcrypt.hash(password, 12);

  try {
    const subAdmin = await createUserWithUniqueMemberId((memberId) => ({
      memberId,
      name,
      email,
      mobile,
      passwordHash,
      role: "SUPER_ADMIN",
      status: "ACTIVE",
      isSubAdmin: true,
      createdByAdminId: session.user.id,
      consentAcceptedAt: new Date(),
    }));

    await logAdminAction({
      actorId: session.user.id,
      action: "SUB_ADMIN_CREATED",
      targetType: "User",
      targetId: subAdmin.id,
      metadata: { name, email },
    });

    return { ok: true, memberId: subAdmin.memberId };
  } catch (error) {
    if (isDuplicateAccountError(error)) {
      return { ok: false, error: "An account with this email or mobile number already exists." };
    }
    throw error;
  }
}

export async function triggerDatabaseBackup(): Promise<{ ok: boolean; error?: string; filename?: string }> {
  const session = await requireAdminSession();

  const result = await runDatabaseBackup(session.user.id);

  await logAdminAction({
    actorId: session.user.id,
    action: result.ok ? "DATABASE_BACKUP_SUCCESS" : "DATABASE_BACKUP_FAILED",
    targetType: "DatabaseBackupLog",
    targetId: result.log.id,
    metadata: { filename: result.log.filename },
  });

  return result.ok ? { ok: true, filename: result.log.filename } : { ok: false, error: result.error };
}

/**
 * Restores the live database from a previously completed backup. Requires
 * the caller to have typed the exact filename back as confirmation — the
 * server re-checks that match too, so this can't be triggered by a stray
 * click or a replayed request with a different filename.
 */
export async function restoreDatabaseBackupAction(
  filename: string,
  confirmFilename: string,
): Promise<{ ok: boolean; error?: string }> {
  const session = await requireAdminSession();

  if (confirmFilename.trim() !== filename) {
    return { ok: false, error: "Typed filename doesn't match — restore cancelled." };
  }

  let result;
  try {
    result = await restoreDatabaseBackup(session.user.id, filename);
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Restore failed." };
  }

  await logAdminAction({
    actorId: session.user.id,
    action: result.ok ? "DATABASE_RESTORE_SUCCESS" : "DATABASE_RESTORE_FAILED",
    targetType: "DatabaseRestoreLog",
    targetId: result.log.id,
    metadata: { filename },
  });

  return result.ok ? { ok: true } : { ok: false, error: result.error };
}
