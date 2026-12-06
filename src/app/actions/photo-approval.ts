"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logAdminAction } from "@/lib/admin/audit";
import { deleteMemberPhoto, deleteCoverPhoto } from "@/lib/public-storage";

export type PhotoKind = "PROFILE" | "COVER";

async function requireAdmin() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/approvals");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");
  return session;
}

function refresh() {
  revalidatePath("/admin/approvals");
  revalidatePath("/admin", "layout");
}

export async function approvePhoto(userId: string, kind: PhotoKind): Promise<{ ok: boolean; error?: string }> {
  const session = await requireAdmin();

  if (kind === "PROFILE") {
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { photoUrl: true, pendingPhotoUrl: true } });
    if (!user?.pendingPhotoUrl) return { ok: false, error: "This photo was already reviewed." };
    await prisma.user.update({
      where: { id: userId },
      data: { photoUrl: user.pendingPhotoUrl, pendingPhotoUrl: null, photoSubmittedAt: null, photoRejectionReason: null },
    });
    await deleteMemberPhoto(user.photoUrl); // old approved upload; placeholders are never deleted
  } else {
    const profile = await prisma.memberProfile.findUnique({ where: { userId }, select: { coverPhotoUrl: true, pendingCoverPhotoUrl: true } });
    if (!profile?.pendingCoverPhotoUrl) return { ok: false, error: "This photo was already reviewed." };
    await prisma.memberProfile.update({
      where: { userId },
      data: { coverPhotoUrl: profile.pendingCoverPhotoUrl, pendingCoverPhotoUrl: null, coverPhotoSubmittedAt: null, coverPhotoRejectionReason: null },
    });
    await deleteCoverPhoto(profile.coverPhotoUrl);
  }

  await prisma.notification.create({
    data: {
      userId,
      title: kind === "PROFILE" ? "Profile photo approved" : "Cover photo approved",
      message: "Your new photo has been approved and is now visible on your profile.",
      link: "/dashboard/profile",
    },
  });
  await logAdminAction({ actorId: session.user.id, action: "APPROVE_PHOTO", targetType: "User", targetId: userId, metadata: { kind } });

  refresh();
  return { ok: true };
}

export async function rejectPhoto(userId: string, kind: PhotoKind, reason: string): Promise<{ ok: boolean; error?: string }> {
  const session = await requireAdmin();
  const why = reason.trim().slice(0, 300) || "The photo did not meet our guidelines.";

  if (kind === "PROFILE") {
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { pendingPhotoUrl: true } });
    if (!user?.pendingPhotoUrl) return { ok: false, error: "This photo was already reviewed." };
    await prisma.user.update({
      where: { id: userId },
      data: { pendingPhotoUrl: null, photoSubmittedAt: null, photoRejectionReason: why },
    });
    await deleteMemberPhoto(user.pendingPhotoUrl);
  } else {
    const profile = await prisma.memberProfile.findUnique({ where: { userId }, select: { pendingCoverPhotoUrl: true } });
    if (!profile?.pendingCoverPhotoUrl) return { ok: false, error: "This photo was already reviewed." };
    await prisma.memberProfile.update({
      where: { userId },
      data: { pendingCoverPhotoUrl: null, coverPhotoSubmittedAt: null, coverPhotoRejectionReason: why },
    });
    await deleteCoverPhoto(profile.pendingCoverPhotoUrl);
  }

  await prisma.notification.create({
    data: {
      userId,
      title: kind === "PROFILE" ? "Profile photo not approved" : "Cover photo not approved",
      message: `Your new photo was not approved: ${why} Please upload a different photo from My Profile.`,
      link: "/dashboard/profile",
    },
  });
  await logAdminAction({ actorId: session.user.id, action: "REJECT_PHOTO", targetType: "User", targetId: userId, metadata: { kind, reason: why } });

  refresh();
  return { ok: true };
}
