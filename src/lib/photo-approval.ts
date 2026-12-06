import { prisma } from "@/lib/prisma";

/**
 * Member photos are approval-gated:
 *  - `User.photoUrl` is what other members see (tree, chat, galleries, lists...).
 *    It only ever holds an admin-approved upload, or one of the generic
 *    placeholders below.
 *  - A new or changed upload goes to `User.pendingPhotoUrl` until an admin
 *    approves it from Admin → Approval. Until then only the member themself
 *    (their own dashboard/profile) and admins see it — use `ownerViewPhotoUrl`.
 * Cover photos follow the same pattern on MemberProfile.
 */

/**
 * The photo to show to the member themself or to an admin: their newest upload
 * even while it waits for approval. Never use this on a page other members see.
 */
export function ownerViewPhotoUrl(user: {
  photoUrl: string | null;
  pendingPhotoUrl?: string | null;
}): string | null {
  return user.pendingPhotoUrl ?? user.photoUrl;
}

const PLACEHOLDER_PREFIX = "/avatars/";

export function placeholderPhotoUrl(gender: string | null | undefined): string {
  const g = gender?.trim().toLowerCase();
  if (g === "male") return "/avatars/male.svg";
  if (g === "female") return "/avatars/female.svg";
  return "/avatars/neutral.svg";
}

export function isPlaceholderPhoto(url: string | null | undefined): boolean {
  return !url || url.startsWith(PLACEHOLDER_PREFIX);
}

/** Fields for a brand-new account whose uploaded photo must wait for approval. */
export function newAccountPhotoFields(uploadedPhotoUrl: string, gender: string | null | undefined) {
  return {
    photoUrl: placeholderPhotoUrl(gender),
    pendingPhotoUrl: uploadedPhotoUrl,
    photoSubmittedAt: new Date(),
  };
}

export async function countPendingPhotoApprovals(): Promise<number> {
  const [photos, covers] = await Promise.all([
    prisma.user.count({ where: { pendingPhotoUrl: { not: null } } }),
    prisma.memberProfile.count({ where: { pendingCoverPhotoUrl: { not: null } } }),
  ]);
  return photos + covers;
}
