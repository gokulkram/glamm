/**
 * One-time migration: copies files that exist only on this PC into the
 * production Vercel Blob store, and points the production database at them.
 *
 *   - ProductFile.storageKey      private-storage/<key>          -> blob private/<key>
 *   - User.photoUrl               public/member-photos/<f>       -> blob public/member-photos/<f>,  url -> /media/member-photos/<f>
 *   - Message.attachmentUrl       public/chat-attachments/<f>    -> blob public/chat-attachments/<f>, url -> /media/chat-attachments/<f>
 *
 * Env (from .env):
 *   NEON_DATABASE_URL_UNPOOLED  production database
 *   BLOB_UPLOAD_TOKEN           read-write token of the production Blob store
 *                               (deliberately NOT BLOB_READ_WRITE_TOKEN, so local dev keeps using the disk)
 *
 * Usage:
 *   npx tsx --env-file=.env scripts/upload-files-to-blob.ts            # dry run, changes nothing
 *   npx tsx --env-file=.env scripts/upload-files-to-blob.ts --apply    # upload + update database
 *
 * Safe to re-run: uploads overwrite the same path, and already-migrated rows are skipped.
 */
import { readFile, stat } from "fs/promises";
import path from "path";
import { put } from "@vercel/blob";
import { PrismaClient } from "@prisma/client";

const apply = process.argv.includes("--apply");
const token = process.env.BLOB_UPLOAD_TOKEN;
const dbUrl = process.env.NEON_DATABASE_URL_UNPOOLED;
if (!dbUrl) throw new Error("NEON_DATABASE_URL_UNPOOLED is not set in .env");
if (apply && !token) throw new Error("BLOB_UPLOAD_TOKEN is not set in .env");

const prisma = new PrismaClient({ datasourceUrl: dbUrl });
const root = process.cwd();
const exists = (p: string) => stat(p).then((s) => s.isFile()).catch(() => false);

async function upload(localPath: string, blobPath: string) {
  if (!apply) return;
  await put(blobPath, await readFile(localPath), {
    access: "private",
    addRandomSuffix: false,
    allowOverwrite: true,
    token,
  });
}

const summary = { uploaded: 0, dbUpdated: 0, missing: [] as string[] };

async function migratePublic(
  label: string,
  folder: "member-photos" | "chat-attachments",
  rows: { id: string; url: string }[],
  save: (id: string, url: string) => Promise<unknown>,
) {
  for (const { id, url } of rows) {
    if (!url.startsWith(`/${folder}/`)) continue; // already /media/... or another folder
    const filename = path.basename(url);
    const local = path.join(root, "public", folder, filename);
    if (!(await exists(local))) {
      summary.missing.push(`${label}: ${url}`);
      continue;
    }
    await upload(local, `public/${folder}/${filename}`);
    if (apply) await save(id, `/media/${folder}/${filename}`);
    summary.uploaded++;
    summary.dbUpdated++;
  }
}

async function main() {
  console.log(apply ? "APPLYING changes to production\n" : "DRY RUN (nothing is changed). Add --apply to run for real.\n");

  // 1. Private product files (paths in DB stay the same)
  const files = await prisma.productFile.findMany({ select: { storageKey: true } });
  for (const { storageKey } of files) {
    const local = path.join(root, "private-storage", storageKey);
    if (!(await exists(local))) {
      summary.missing.push(`ProductFile: ${storageKey}`);
      continue;
    }
    await upload(local, `private/${storageKey}`);
    summary.uploaded++;
  }

  // 2. Member photos
  const users = await prisma.user.findMany({ where: { photoUrl: { not: null } }, select: { id: true, photoUrl: true } });
  await migratePublic(
    "User.photoUrl",
    "member-photos",
    users.map((u) => ({ id: u.id, url: u.photoUrl! })),
    (id, url) => prisma.user.update({ where: { id }, data: { photoUrl: url } }),
  );

  // 3. Chat attachments
  const messages = await prisma.message.findMany({
    where: { attachmentUrl: { not: null } },
    select: { id: true, attachmentUrl: true },
  });
  await migratePublic(
    "Message.attachmentUrl",
    "chat-attachments",
    messages.map((m) => ({ id: m.id, url: m.attachmentUrl! })),
    (id, url) => prisma.message.update({ where: { id }, data: { attachmentUrl: url } }),
  );

  console.log(`${apply ? "Uploaded" : "Would upload"}: ${summary.uploaded} files`);
  console.log(`${apply ? "Updated" : "Would update"}: ${summary.dbUpdated} database URLs`);
  if (summary.missing.length) {
    console.log(`\nNot found on this PC (skipped, ${summary.missing.length}):`);
    for (const m of summary.missing) console.log("  " + m);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
