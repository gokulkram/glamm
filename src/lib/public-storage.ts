import { mkdir, writeFile, unlink } from "fs/promises";
import { randomUUID } from "crypto";
import path from "path";
import { blobDel, blobPut, isBlobEnabled } from "@/lib/blob";

/**
 * Public, unguessable-random-filename images (member photos, covers, chat
 * attachments, etc). Anyone with the exact link can view them.
 *
 * - Local dev / tests: written under public/<folder>/ and served as static
 *   files at /<folder>/<file>.
 * - On Vercel (Blob enabled): stored in the Blob store at public/<folder>/<file>
 *   and served by the /media/<folder>/<file> route. URLs saved before the
 *   switch (/<folder>/<file>) keep working from the deployed public/ folder.
 */
export const PUBLIC_FOLDERS = [
  "member-photos",
  "product-covers",
  "chat-attachments",
  "news-event-images",
  "announcement-images",
  "plan-images",
] as const;
export type PublicFolder = (typeof PUBLIC_FOLDERS)[number];

export function generatePhotoFilename(originalFileName: string) {
  const ext = path.extname(originalFileName).toLowerCase().replace(/[^a-z0-9.]/g, "") || ".jpg";
  return `${randomUUID()}${ext}`;
}

async function savePublicFile(folder: PublicFolder, filename: string, data: Buffer): Promise<string> {
  if (isBlobEnabled()) {
    await blobPut(`public/${folder}/${filename}`, data);
    return `/media/${folder}/${filename}`;
  }
  const dir = path.resolve(process.cwd(), "public", folder);
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, filename), data);
  return `/${folder}/${filename}`;
}

/** Deletes a file given its public URL path, if it's one this app saved in that folder. */
async function deletePublicFile(folder: PublicFolder, url: string | null | undefined): Promise<void> {
  if (!url) return;
  const blobPrefix = `/media/${folder}/`;
  const localPrefix = `/${folder}/`;
  if (url.startsWith(blobPrefix)) {
    const filename = path.basename(url.slice(blobPrefix.length));
    await blobDel(`public/${folder}/${filename}`);
  } else if (url.startsWith(localPrefix)) {
    const filename = path.basename(url.slice(localPrefix.length));
    await unlink(path.resolve(process.cwd(), "public", folder, filename)).catch(() => {});
  }
}

export const saveMemberPhoto = (filename: string, data: Buffer) => savePublicFile("member-photos", filename, data);
/** Saves a pre-built SVG string (used for generated sample-data avatars). */
export const saveMemberPhotoSvg = (filename: string, svg: string) => saveMemberPhoto(filename, Buffer.from(svg));
export const deleteMemberPhoto = (url: string | null | undefined) => deletePublicFile("member-photos", url);

export const saveProductCoverImage = (filename: string, data: Buffer) => savePublicFile("product-covers", filename, data);
export const deleteProductCoverImage = (url: string | null | undefined) => deletePublicFile("product-covers", url);

export const saveNewsEventImage = (filename: string, data: Buffer) => savePublicFile("news-event-images", filename, data);
export const deleteNewsEventImage = (url: string | null | undefined) => deletePublicFile("news-event-images", url);

export const saveAnnouncementImage = (filename: string, data: Buffer) => savePublicFile("announcement-images", filename, data);
export const deleteAnnouncementImage = (url: string | null | undefined) => deletePublicFile("announcement-images", url);

export const savePlanImage = (filename: string, data: Buffer) => savePublicFile("plan-images", filename, data);
export const deletePlanImage = (url: string | null | undefined) => deletePublicFile("plan-images", url);

/** Chat image/voice attachments — same unguessable-link privacy model as member photos. */
export const saveChatAttachment = (filename: string, data: Buffer) => savePublicFile("chat-attachments", filename, data);
