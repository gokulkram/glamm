"use server";

import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logAdminAction } from "@/lib/admin/audit";

async function requireAdminSession() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/categories");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");
  return session;
}

const categorySchema = z.object({
  name: z.string().trim().min(2).max(100),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(2)
    .max(100)
    .regex(/^[a-z0-9-]+$/, "Lowercase letters, numbers and hyphens only."),
  description: z.string().trim().max(500).optional().or(z.literal("")),
});

export async function createCategory(
  formData: FormData,
): Promise<{ ok: boolean; error?: string }> {
  const session = await requireAdminSession();

  const parsed = categorySchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid category." };
  }

  try {
    const category = await prisma.productCategory.create({ data: parsed.data });
    await logAdminAction({
      actorId: session.user.id,
      action: "CREATE_CATEGORY",
      targetType: "ProductCategory",
      targetId: category.id,
    });
  } catch (error) {
    if (error instanceof Error && "code" in error && (error as { code?: string }).code === "P2002") {
      return { ok: false, error: "A category with this slug already exists." };
    }
    throw error;
  }

  return { ok: true };
}
