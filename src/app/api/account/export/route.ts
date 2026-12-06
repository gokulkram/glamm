import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Login required." }, { status: 401 });

  const userId = session.user.id;

  const [user, profile, registrations, orders, entitlements, silverPoints, goldenPoints, tickets, referralsMade, treePlacement] =
    await Promise.all([
      prisma.user.findUnique({
        where: { id: userId },
        select: { memberId: true, name: true, email: true, mobile: true, role: true, status: true, createdAt: true },
      }),
      prisma.memberProfile.findUnique({ where: { userId } }),
      prisma.registration.findMany({ where: { userId } }),
      prisma.order.findMany({ where: { userId } }),
      prisma.downloadEntitlement.findMany({ where: { userId }, include: { product: { select: { name: true } } } }),
      prisma.silverPointLedger.findMany({ where: { userId } }),
      prisma.goldenPointLedger.findMany({ where: { userId } }),
      prisma.supportTicket.findMany({ where: { userId } }),
      prisma.referralRelationship.findMany({ where: { referrerId: userId } }),
      prisma.treePlacement.findUnique({ where: { userId } }),
    ]);

  const exportData = {
    exportedAt: new Date().toISOString(),
    account: user,
    profile,
    registrations,
    orders,
    downloadEntitlements: entitlements,
    silverPointLedger: silverPoints,
    goldenPointLedger: goldenPoints,
    supportTickets: tickets,
    referralsMade,
    treePlacement,
  };

  return new NextResponse(JSON.stringify(exportData, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="my-data-${Date.now()}.json"`,
    },
  });
}
