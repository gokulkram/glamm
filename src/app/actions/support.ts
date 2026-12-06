"use server";

import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logAdminAction } from "@/lib/admin/audit";
import { sendTicketReplyEmail } from "@/lib/mailer";

const ticketSchema = z.object({
  subject: z.string().trim().min(3).max(200),
  message: z.string().trim().min(10).max(5000),
  type: z.enum(["COMPLAINT", "QUERY", "DISPUTE", "FEEDBACK", "OTHER"]).default("OTHER"),
  categoryId: z.string().trim().optional().or(z.literal("")),
  productId: z.string().trim().optional().or(z.literal("")),
});

export async function createSupportTicket(
  formData: FormData,
): Promise<{ ok: boolean; error?: string; ticketId?: string }> {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/dashboard/support");

  const raw = Object.fromEntries(formData.entries());
  const parsed = ticketSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid ticket." };
  }

  const { subject, message, type, categoryId, productId } = parsed.data;

  // Only accept a product the member actually owns.
  let ownedProductId: string | null = null;
  if (productId) {
    const owned = await prisma.downloadEntitlement.findFirst({
      where: { userId: session.user.id, productId },
      select: { productId: true },
    });
    if (!owned) return { ok: false, error: "Choose a product you have purchased." };
    ownedProductId = owned.productId;
  }

  const ticket = await prisma.supportTicket.create({
    data: {
      userId: session.user.id,
      subject,
      message,
      type,
      categoryId: categoryId || null,
      productId: ownedProductId,
      status: "OPEN",
    },
  });

  return { ok: true, ticketId: ticket.id };
}

export async function getActiveSupportCategories() {
  return prisma.supportCategory.findMany({ where: { isActive: true }, orderBy: { name: "asc" } });
}

export async function createSupportCategory(
  formData: FormData,
): Promise<{ ok: boolean; error?: string }> {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const name = (formData.get("name") as string | null)?.trim();
  if (!name || name.length < 2) return { ok: false, error: "Enter a category name." };

  try {
    await prisma.supportCategory.create({ data: { name } });
  } catch {
    return { ok: false, error: "A category with this name already exists." };
  }

  return { ok: true };
}

export async function toggleSupportCategoryActive(categoryId: string): Promise<{ ok: boolean }> {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const category = await prisma.supportCategory.findUniqueOrThrow({ where: { id: categoryId } });
  await prisma.supportCategory.update({ where: { id: categoryId }, data: { isActive: !category.isActive } });

  return { ok: true };
}

export async function addTicketResponse(
  ticketId: string,
  formData: FormData,
): Promise<{ ok: boolean; error?: string }> {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login");

  const ticket = await prisma.supportTicket.findUnique({ where: { id: ticketId } });
  if (!ticket) return { ok: false, error: "Ticket not found." };

  const isOwner = ticket.userId === session.user.id;
  const isAdmin = session.user.role === "SUPER_ADMIN";
  if (!isOwner && !isAdmin) return { ok: false, error: "Not authorized." };

  const message = (formData.get("message") as string | null)?.trim();
  if (!message || message.length < 2) {
    return { ok: false, error: "Enter a message." };
  }

  await prisma.ticketResponse.create({
    data: { ticketId, responderId: session.user.id, message },
  });

  if (isAdmin && ticket.status === "OPEN") {
    await prisma.supportTicket.update({ where: { id: ticketId }, data: { status: "IN_PROGRESS" } });
  }

  // Someone other than the ticket owner replied (i.e. support/admin) — email
  // the owner directly rather than relying on them to come back and check.
  if (!isOwner) {
    const owner = await prisma.user.findUnique({ where: { id: ticket.userId }, select: { email: true, name: true } });
    if (owner) {
      await sendTicketReplyEmail({ to: owner.email, name: owner.name, ticketSubject: ticket.subject, replyMessage: message });
    }
  }

  return { ok: true };
}

export async function setTicketStatus(
  ticketId: string,
  status: "OPEN" | "IN_PROGRESS" | "RESOLVED" | "CLOSED",
): Promise<{ ok: boolean; error?: string }> {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const current = await prisma.supportTicket.findUnique({ where: { id: ticketId }, select: { resolvedAt: true } });
  if (!current) return { ok: false, error: "Ticket not found." };

  const isDone = status === "RESOLVED" || status === "CLOSED";
  await prisma.supportTicket.update({
    where: { id: ticketId },
    data: { status, resolvedAt: isDone ? (current.resolvedAt ?? new Date()) : null },
  });

  await logAdminAction({
    actorId: session.user.id,
    action: "SET_TICKET_STATUS",
    targetType: "SupportTicket",
    targetId: ticketId,
    metadata: { status },
  });

  return { ok: true };
}
