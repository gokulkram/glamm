import { NextResponse, type NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { readPrivateFile } from "@/lib/storage";

export async function GET(_request: NextRequest, { params }: { params: Promise<{ memberId: string }> }) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Not authorized." }, { status: 403 });
  }

  const { memberId } = await params;
  const member = await prisma.cricketTeamMember.findUnique({ where: { id: memberId } });
  if (!member || !member.idProofStorageKey) return NextResponse.json({ error: "Not found." }, { status: 404 });

  const buffer = await readPrivateFile(member.idProofStorageKey);
  return new NextResponse(buffer, {
    headers: {
      "Content-Disposition": `attachment; filename="${member.idProofFileName ?? "id-proof"}"`,
      "Content-Type": "application/octet-stream",
    },
  });
}
