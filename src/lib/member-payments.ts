import { prisma } from "@/lib/prisma";

export async function recordMemberPayment({
  recordedById,
  memberId,
  amount,
  transactionId,
  transactionDate,
  note,
}: {
  recordedById: string;
  memberId: string;
  amount: number;
  transactionId: string;
  transactionDate: Date;
  note: string | null;
}) {
  const member = await prisma.user.findUnique({ where: { memberId: memberId.toUpperCase() } });
  if (!member) throw new Error(`No member found with Member ID "${memberId}".`);

  return prisma.memberPayment.create({
    data: {
      userId: member.id,
      amount,
      transactionId,
      transactionDate,
      note,
      recordedById,
    },
  });
}

export async function getMemberPayments(userId: string) {
  const payments = await prisma.memberPayment.findMany({
    where: { userId },
    orderBy: { transactionDate: "desc" },
  });
  const totalReceived = payments.reduce((sum, p) => sum + Number(p.amount), 0);
  return { payments, totalReceived };
}

export async function getAllMemberPayments() {
  return prisma.memberPayment.findMany({
    include: {
      user: { select: { memberId: true, name: true } },
      recordedBy: { select: { memberId: true, name: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 200,
  });
}
