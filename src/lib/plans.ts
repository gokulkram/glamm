import { prisma } from "@/lib/prisma";

export async function getAllPlans() {
  return prisma.plan.findMany({
    include: { createdBy: { select: { memberId: true, name: true } } },
    orderBy: { createdAt: "desc" },
  });
}

export async function getPlans() {
  return prisma.plan.findMany({ orderBy: { createdAt: "desc" } });
}
