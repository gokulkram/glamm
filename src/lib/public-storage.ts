import { mkdir, writeFile, unlink } from "fs/promises";
import { randomUUID } from "crypto";
import path from "path";

const MEMBER_PHOTOS_DIR = path.resolve(process.cwd(), "public", "member-photos");
const PRODUCT_COVERS_DIR = path.resolve(process.cwd(), "public", "product-covers");
const CHAT_ATTACHMENTS_DIR = path.resolve(process.cwd(), "public", "chat-attachments");
const NEWS_EVENT_IMAGES_DIR = path.resolve(process.cwd(), "public", "news-event-images");
const ANNOUNCEMENT_IMAGES_DIR = path.resolve(process.cwd(), "public", "announcement-images");
const PLAN_IMAGES_DIR = path.resolve(process.cwd(), "public", "plan-images");
const REFERRAL_ATTACHMENTS_DIR = path.resolve(process.cwd(), "public", "referral-attachments");
const CRICKET_LOGOS_DIR = path.resolve(process.cwd(), "public", "cricket-logos");
const CRICKET_PLAYER_PHOTOS_DIR = path.resolve(process.cwd(), "public", "cricket-player-photos");
const COVER_PHOTOS_DIR = path.resolve(process.cwd(), "public", "cover-photos");

export function generatePhotoFilename(originalFileName: string) {
  const ext = path.extname(originalFileName).toLowerCase().replace(/[^a-z0-9.]/g, "") || ".jpg";
  return `${randomUUID()}${ext}`;
}

/** Saves a member profile photo under public/member-photos and returns its public URL path. */
export async function saveMemberPhoto(filename: string, data: Buffer): Promise<string> {
  await mkdir(MEMBER_PHOTOS_DIR, { recursive: true });
  await writeFile(path.join(MEMBER_PHOTOS_DIR, filename), data);
  return `/member-photos/${filename}`;
}

/** Saves a pre-built SVG string (used for generated sample-data avatars). */
export async function saveMemberPhotoSvg(filename: string, svg: string): Promise<string> {
  return saveMemberPhoto(filename, Buffer.from(svg));
}

/** Deletes a member photo given its public URL path (e.g. "/member-photos/xyz.jpg"). */
export async function deleteMemberPhoto(photoUrl: string | null | undefined): Promise<void> {
  if (!photoUrl || !photoUrl.startsWith("/member-photos/")) return;
  const filename = photoUrl.replace("/member-photos/", "");
  await unlink(path.join(MEMBER_PHOTOS_DIR, filename)).catch(() => {});
}

/** Saves a product cover image under public/product-covers and returns its public URL path. */
export async function saveProductCoverImage(filename: string, data: Buffer): Promise<string> {
  await mkdir(PRODUCT_COVERS_DIR, { recursive: true });
  await writeFile(path.join(PRODUCT_COVERS_DIR, filename), data);
  return `/product-covers/${filename}`;
}

/** Deletes a product cover image given its public URL path, if it's one this app saved. */
export async function deleteProductCoverImage(coverImageUrl: string | null | undefined): Promise<void> {
  if (!coverImageUrl || !coverImageUrl.startsWith("/product-covers/")) return;
  const filename = coverImageUrl.replace("/product-covers/", "");
  await unlink(path.join(PRODUCT_COVERS_DIR, filename)).catch(() => {});
}

/** Saves a News & Events image under public/news-event-images and returns its public URL path. */
export async function saveNewsEventImage(filename: string, data: Buffer): Promise<string> {
  await mkdir(NEWS_EVENT_IMAGES_DIR, { recursive: true });
  await writeFile(path.join(NEWS_EVENT_IMAGES_DIR, filename), data);
  return `/news-event-images/${filename}`;
}

/** Deletes a News & Events image given its public URL path, if it's one this app saved. */
export async function deleteNewsEventImage(imageUrl: string | null | undefined): Promise<void> {
  if (!imageUrl || !imageUrl.startsWith("/news-event-images/")) return;
  const filename = imageUrl.replace("/news-event-images/", "");
  await unlink(path.join(NEWS_EVENT_IMAGES_DIR, filename)).catch(() => {});
}

/** Saves an announcement image under public/announcement-images and returns its public URL path. */
export async function saveAnnouncementImage(filename: string, data: Buffer): Promise<string> {
  await mkdir(ANNOUNCEMENT_IMAGES_DIR, { recursive: true });
  await writeFile(path.join(ANNOUNCEMENT_IMAGES_DIR, filename), data);
  return `/announcement-images/${filename}`;
}

/** Deletes an announcement image given its public URL path, if it's one this app saved. */
export async function deleteAnnouncementImage(imageUrl: string | null | undefined): Promise<void> {
  if (!imageUrl || !imageUrl.startsWith("/announcement-images/")) return;
  const filename = imageUrl.replace("/announcement-images/", "");
  await unlink(path.join(ANNOUNCEMENT_IMAGES_DIR, filename)).catch(() => {});
}

/** Saves a business/compensation plan image under public/plan-images and returns its public URL path. */
export async function savePlanImage(filename: string, data: Buffer): Promise<string> {
  await mkdir(PLAN_IMAGES_DIR, { recursive: true });
  await writeFile(path.join(PLAN_IMAGES_DIR, filename), data);
  return `/plan-images/${filename}`;
}

/** Deletes a plan image given its public URL path, if it's one this app saved. */
export async function deletePlanImage(imageUrl: string | null | undefined): Promise<void> {
  if (!imageUrl || !imageUrl.startsWith("/plan-images/")) return;
  const filename = imageUrl.replace("/plan-images/", "");
  await unlink(path.join(PLAN_IMAGES_DIR, filename)).catch(() => {});
}

/** Saves a referral-share attachment document under public/referral-attachments and returns its public URL path. */
export async function saveReferralAttachment(filename: string, data: Buffer): Promise<string> {
  await mkdir(REFERRAL_ATTACHMENTS_DIR, { recursive: true });
  await writeFile(path.join(REFERRAL_ATTACHMENTS_DIR, filename), data);
  return `/referral-attachments/${filename}`;
}

/** Deletes a referral-share attachment given its public URL path, if it's one this app saved. */
export async function deleteReferralAttachment(fileUrl: string | null | undefined): Promise<void> {
  if (!fileUrl || !fileUrl.startsWith("/referral-attachments/")) return;
  const filename = fileUrl.replace("/referral-attachments/", "");
  await unlink(path.join(REFERRAL_ATTACHMENTS_DIR, filename)).catch(() => {});
}

/** Saves a cricket team logo under public/cricket-logos and returns its public URL path. */
export async function saveCricketTeamLogo(filename: string, data: Buffer): Promise<string> {
  await mkdir(CRICKET_LOGOS_DIR, { recursive: true });
  await writeFile(path.join(CRICKET_LOGOS_DIR, filename), data);
  return `/cricket-logos/${filename}`;
}

/** Deletes a cricket team logo given its public URL path, if it's one this app saved. */
export async function deleteCricketTeamLogo(logoUrl: string | null | undefined): Promise<void> {
  if (!logoUrl || !logoUrl.startsWith("/cricket-logos/")) return;
  const filename = logoUrl.replace("/cricket-logos/", "");
  await unlink(path.join(CRICKET_LOGOS_DIR, filename)).catch(() => {});
}

/** Saves a cricket player photo under public/cricket-player-photos and returns its public URL path. */
export async function saveCricketPlayerPhoto(filename: string, data: Buffer): Promise<string> {
  await mkdir(CRICKET_PLAYER_PHOTOS_DIR, { recursive: true });
  await writeFile(path.join(CRICKET_PLAYER_PHOTOS_DIR, filename), data);
  return `/cricket-player-photos/${filename}`;
}

/** Deletes a cricket player photo given its public URL path, if it's one this app saved. */
export async function deleteCricketPlayerPhoto(photoUrl: string | null | undefined): Promise<void> {
  if (!photoUrl || !photoUrl.startsWith("/cricket-player-photos/")) return;
  const filename = photoUrl.replace("/cricket-player-photos/", "");
  await unlink(path.join(CRICKET_PLAYER_PHOTOS_DIR, filename)).catch(() => {});
}

/** Saves a profile cover photo under public/cover-photos and returns its public URL path. */
export async function saveCoverPhoto(filename: string, data: Buffer): Promise<string> {
  await mkdir(COVER_PHOTOS_DIR, { recursive: true });
  await writeFile(path.join(COVER_PHOTOS_DIR, filename), data);
  return `/cover-photos/${filename}`;
}

/** Deletes a profile cover photo given its public URL path, if it's one this app saved. */
export async function deleteCoverPhoto(coverPhotoUrl: string | null | undefined): Promise<void> {
  if (!coverPhotoUrl || !coverPhotoUrl.startsWith("/cover-photos/")) return;
  const filename = coverPhotoUrl.replace("/cover-photos/", "");
  await unlink(path.join(COVER_PHOTOS_DIR, filename)).catch(() => {});
}

/**
 * Saves a chat image/voice attachment under public/chat-attachments and
 * returns its public URL path. Same unguessable-random-filename privacy
 * model already used for member photos in this app — not a signed/private
 * URL — anyone with the exact link could view it.
 */
export async function saveChatAttachment(filename: string, data: Buffer): Promise<string> {
  await mkdir(CHAT_ATTACHMENTS_DIR, { recursive: true });
  await writeFile(path.join(CHAT_ATTACHMENTS_DIR, filename), data);
  return `/chat-attachments/${filename}`;
}
