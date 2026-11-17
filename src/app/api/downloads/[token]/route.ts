import { NextResponse, type NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { verifyDownloadToken } from "@/lib/download-token";
import { readPrivateFileStream } from "@/lib/storage";
import { getClientIp, rateLimit } from "@/lib/rate-limit";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ token: string }> },
) {
  const ip = await getClientIp();
  const limit = rateLimit(`download:${ip}`, 30, 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json({ error: "Too many download requests. Slow down." }, { status: 429 });
  }

  const { token } = await params;
  const verified = await verifyDownloadToken(token);
  if (!verified) {
    return NextResponse.json({ error: "This download link is invalid or has expired." }, { status: 401 });
  }

  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Log in to download this file." }, { status: 401 });
  }

  const entitlement = await prisma.downloadEntitlement.findUnique({
    where: { id: verified.entitlementId },
    include: { product: { include: { files: { orderBy: { createdAt: "desc" }, take: 1 } } } },
  });

  if (!entitlement || entitlement.userId !== session.user.id) {
    return NextResponse.json({ error: "Download not found." }, { status: 404 });
  }

  const claim = await prisma.downloadEntitlement.updateMany({
    where: { id: entitlement.id, downloadsUsed: { lt: entitlement.maxDownloads } },
    data: { downloadsUsed: { increment: 1 } },
  });

  if (claim.count === 0) {
    return NextResponse.json(
      { error: "The download limit for this order has already been used." },
      { status: 403 },
    );
  }

  const file = entitlement.product.files[0];
  if (!file) {
    return NextResponse.json({ error: "No file is attached to this product." }, { status: 500 });
  }

  await prisma.downloadLog.create({
    data: {
      entitlementId: entitlement.id,
      userId: session.user.id,
      ipAddress: request.headers.get("x-forwarded-for") ?? undefined,
      userAgent: request.headers.get("user-agent") ?? undefined,
    },
  });

  const stream = await readPrivateFileStream(file.storageKey);
  if (!stream) return NextResponse.json({ error: "File not found." }, { status: 404 });

  return new NextResponse(stream, {
    headers: {
      "Content-Type": file.mimeType,
      "Content-Disposition": `attachment; filename="${file.originalFileName.replace(/"/g, "")}"`,
      "Content-Length": String(file.sizeBytes),
      "Cache-Control": "no-store",
    },
  });
}
