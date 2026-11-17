import { NextResponse, type NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { readPrivateFileStream } from "@/lib/storage";

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Not authorized." }, { status: 403 });

  const { id } = await params;
  const doc = await prisma.memberDocument.findUnique({ where: { id } });
  if (!doc) return NextResponse.json({ error: "Not found." }, { status: 404 });

  if (doc.userId !== session.user.id && session.user.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Not authorized." }, { status: 403 });
  }

  const stream = await readPrivateFileStream(doc.storageKey);
  if (!stream) return NextResponse.json({ error: "File not found." }, { status: 404 });
  return new NextResponse(stream, {
    headers: {
      "Content-Disposition": `attachment; filename="${doc.originalFileName}"`,
      "Content-Type": "application/octet-stream",
    },
  });
}
