"use server";

import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logAdminAction } from "@/lib/admin/audit";

async function requireAdminSession() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/settings");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");
  return session;
}

export async function updateAppSetting(
  key: string,
  value: string,
): Promise<{ ok: boolean; error?: string }> {
  const session = await requireAdminSession();

  await prisma.appSetting.upsert({
    where: { key },
    update: { value },
    create: { key, value },
  });

  await logAdminAction({
    actorId: session.user.id,
    action: "UPDATE_APP_SETTING",
    targetType: "AppSetting",
    targetId: key,
    metadata: { value },
  });

  return { ok: true };
}
