import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { toCsv } from "@/lib/csv";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const members = await prisma.user.findMany({ orderBy: { createdAt: "desc" } });
  const csv = toCsv(
    ["Member ID", "Name", "Email", "Mobile", "Role", "Status", "Joined"],
    members.map((m) => [
      m.memberId,
      m.name,
      m.email,
      m.mobile,
      m.role,
      m.status,
      m.createdAt.toISOString(),
    ]),
  );

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="members-${Date.now()}.csv"`,
    },
  });
}
