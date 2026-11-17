import { prisma } from "@/lib/prisma";

export async function getPublishedNewsEvents() {
  return prisma.newsEvent.findMany({
    where: { isPublished: true },
    orderBy: [{ eventDate: "desc" }, { createdAt: "desc" }],
  });
}

export async function getAllNewsEvents() {
  return prisma.newsEvent.findMany({
    include: { createdBy: { select: { memberId: true, name: true } } },
    orderBy: { createdAt: "desc" },
  });
}

export async function getNewsEvent(id: string) {
  return prisma.newsEvent.findUnique({ where: { id } });
}
