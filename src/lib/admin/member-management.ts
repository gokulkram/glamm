import { prisma } from "@/lib/prisma";
import { getMemberPayments } from "@/lib/member-payments";

export async function getMemberDetail(userId: string) {
  return prisma.user.findUnique({
    where: { id: userId },
    include: {
      profile: true,
      treePlacement: true,
      registrations: { orderBy: { createdAt: "desc" } },
    },
  });
}

export async function getLoginHistory(userId: string, take = 50) {
  return prisma.loginEvent.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take,
  });
}

export async function getMemberDocuments(userId: string) {
  return prisma.memberDocument.findMany({
    where: { userId },
    include: { uploadedBy: { select: { memberId: true, name: true } } },
    orderBy: { createdAt: "desc" },
  });
}

export async function getMemberAccountStatement(userId: string) {
  const [payments, silver, golden, bonus, orders] = await Promise.all([
    getMemberPayments(userId),
    prisma.silverPointLedger.aggregate({ where: { userId, status: "APPROVED" }, _sum: { points: true } }),
    prisma.goldenPointLedger.aggregate({ where: { userId, status: "APPROVED" }, _sum: { points: true } }),
    prisma.bonusPointLedger.aggregate({ where: { userId, status: "APPROVED" }, _sum: { points: true } }),
    prisma.order.findMany({ where: { userId }, orderBy: { createdAt: "desc" } }),
  ]);

  return {
    payments: payments.payments,
    totalReceived: payments.totalReceived,
    silverPoints: silver._sum.points ?? 0,
    goldenPoints: golden._sum.points ?? 0,
    bonusPoints: bonus._sum.points ?? 0,
    orders,
  };
}
