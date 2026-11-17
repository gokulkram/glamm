import { createReadStream } from "fs";
import { mkdir, readFile, stat, unlink, writeFile } from "fs/promises";
import { randomUUID } from "crypto";
import path from "path";
import { Readable } from "stream";
import { blobDel, blobGetBuffer, blobGetStream, blobPut, isBlobEnabled } from "@/lib/blob";

// "blob" (Vercel Blob, private) is chosen automatically when Blob credentials
// are present; otherwise "local" (files under PRIVATE_STORAGE_LOCAL_PATH).
const configuredDriver = process.env.PRIVATE_STORAGE_DRIVER;
const localRoot = path.resolve(
  process.cwd(),
  process.env.PRIVATE_STORAGE_LOCAL_PATH ?? "./private-storage",
);

function resolveDriver(): "local" | "blob" {
  if (configuredDriver === "blob" || (!configuredDriver && isBlobEnabled())) return "blob";
  if (!configuredDriver || configuredDriver === "local") return "local";
  throw new Error(
    `Private storage driver "${configuredDriver}" is not implemented. Use "local" for development or "blob" (Vercel Blob) in production.`,
  );
}

const blobPath = (key: string) => `private/${key}`;

/** `key` must be a server-generated identifier, never a user-supplied filename. */
export async function savePrivateFile(key: string, data: Buffer): Promise<void> {
  if (resolveDriver() === "blob") return blobPut(blobPath(key), data);
  const filePath = path.join(localRoot, key);
  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(filePath, data);
}

export async function readPrivateFile(key: string): Promise<Buffer> {
  if (resolveDriver() === "blob") return blobGetBuffer(blobPath(key));
  return readFile(path.join(localRoot, key));
}

/**
 * Streams a private file (null if it doesn't exist). Route handlers should
 * use this rather than readPrivateFile: Vercel caps buffered function
 * responses at 4.5 MB, but streamed responses are exempt.
 */
export async function readPrivateFileStream(key: string): Promise<ReadableStream<Uint8Array> | null> {
  if (resolveDriver() === "blob") return (await blobGetStream(blobPath(key)))?.stream ?? null;
  const filePath = path.join(localRoot, key);
  const exists = await stat(filePath).then((s) => s.isFile()).catch(() => false);
  if (!exists) return null;
  return Readable.toWeb(createReadStream(filePath)) as ReadableStream<Uint8Array>;
}

export async function deletePrivateFile(key: string): Promise<void> {
  if (resolveDriver() === "blob") return blobDel(blobPath(key));
  await unlink(path.join(localRoot, key)).catch(() => {});
}

export function generateStorageKey(originalFileName: string) {
  const ext = path.extname(originalFileName).replace(/[^a-zA-Z0-9.]/g, "");
  return `${randomUUID()}${ext}`;
}
