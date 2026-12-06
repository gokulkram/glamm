import { del, get, put } from "@vercel/blob";

/**
 * Vercel Blob is used whenever its credentials are present (a connected Blob
 * store on Vercel sets BLOB_READ_WRITE_TOKEN, or BLOB_STORE_ID with OIDC).
 * Without them — local development and tests — callers fall back to the
 * local filesystem, exactly as before.
 *
 * Everything goes into ONE private store. Product/member files are only ever
 * read back through the app's own permission-checked routes; public images are
 * served through the /media route.
 */
export function isBlobEnabled() {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);
}

export async function blobPut(pathname: string, data: Buffer): Promise<void> {
  await put(pathname, data, {
    access: "private",
    addRandomSuffix: false,
    allowOverwrite: true,
  });
}

/** Returns the blob's stream and content type, or null if it doesn't exist. */
export async function blobGetStream(
  pathname: string,
): Promise<{ stream: ReadableStream<Uint8Array>; contentType: string; size: number } | null> {
  const result = await get(pathname, { access: "private" });
  if (!result || result.statusCode !== 200) return null;
  return { stream: result.stream, contentType: result.blob.contentType, size: result.blob.size };
}

export async function blobGetBuffer(pathname: string): Promise<Buffer> {
  const result = await blobGetStream(pathname);
  if (!result) throw new Error(`Blob not found: ${pathname}`);
  return Buffer.from(await new Response(result.stream).arrayBuffer());
}

export async function blobDel(pathname: string): Promise<void> {
  await del(pathname).catch(() => {});
}
