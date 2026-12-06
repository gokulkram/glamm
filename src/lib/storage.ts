import { mkdir, readFile, unlink, writeFile } from "fs/promises";
import { randomUUID } from "crypto";
import path from "path";

const driver = process.env.PRIVATE_STORAGE_DRIVER ?? "local";
const localRoot = path.resolve(
  process.cwd(),
  process.env.PRIVATE_STORAGE_LOCAL_PATH ?? "./private-storage",
);

function assertLocalDriver() {
  if (driver !== "local") {
    throw new Error(
      `Private storage driver "${driver}" is not implemented yet. Set PRIVATE_STORAGE_DRIVER=local for development, or implement the S3 driver before using it in production.`,
    );
  }
}

/** `key` must be a server-generated identifier, never a user-supplied filename. */
export async function savePrivateFile(key: string, data: Buffer): Promise<void> {
  assertLocalDriver();
  const filePath = path.join(localRoot, key);
  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(filePath, data);
}

export async function readPrivateFile(key: string): Promise<Buffer> {
  assertLocalDriver();
  return readFile(path.join(localRoot, key));
}

export async function deletePrivateFile(key: string): Promise<void> {
  assertLocalDriver();
  await unlink(path.join(localRoot, key)).catch(() => {});
}

export function generateStorageKey(originalFileName: string) {
  const ext = path.extname(originalFileName).replace(/[^a-zA-Z0-9.]/g, "");
  return `${randomUUID()}${ext}`;
}
