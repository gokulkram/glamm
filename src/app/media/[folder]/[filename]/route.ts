import { NextResponse, type NextRequest } from "next/server";
import { blobGetStream, isBlobEnabled } from "@/lib/blob";
import { PUBLIC_FOLDERS, type PublicFolder } from "@/lib/public-storage";

// Server-generated names only: <uuid>.<ext>, or generated avatars such as
// demo000026.svg. No slashes or dots in the name, so no path traversal.
const FILENAME_PATTERN = /^[a-z0-9-]{1,64}\.[a-z0-9]{1,10}$/;

/**
 * Serves public images (member photos, covers, chat attachments, ...) from
 * the private Blob store. Only files under public/<known-folder>/ are ever
 * reachable here — private product files live under private/ and can't be.
 */
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ folder: string; filename: string }> },
) {
  const { folder, filename } = await params;
  if (
    !isBlobEnabled() ||
    !PUBLIC_FOLDERS.includes(folder as PublicFolder) ||
    !FILENAME_PATTERN.test(filename)
  ) {
    return new NextResponse("Not found", { status: 404 });
  }

  const file = await blobGetStream(`public/${folder}/${filename}`);
  if (!file) return new NextResponse("Not found", { status: 404 });

  return new NextResponse(file.stream, {
    headers: {
      "Content-Type": file.contentType || "application/octet-stream",
      "Content-Length": String(file.size),
      // Filenames are random and never reused, so the content never changes.
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
      // User-uploaded content: never let it run scripts (e.g. an SVG).
      "Content-Security-Policy": "default-src 'none'; img-src 'self'; media-src 'self'; style-src 'unsafe-inline'; sandbox",
    },
  });
}
