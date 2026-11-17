"use server";

import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getClientIp, rateLimit } from "@/lib/rate-limit";
import { DEFAULT_RESET_PASSWORD } from "@/lib/password-defaults";
import type { ResetPasswordState } from "@/lib/reset-password-action-state";

const RESET_LIMIT = 5;
const RESET_WINDOW_MS = 60 * 60 * 1000;

const emailSchema = z.string().trim().toLowerCase().email("Enter a valid email address.");

export async function resetPasswordToDefault(
  _prevState: ResetPasswordState,
  formData: FormData,
): Promise<ResetPasswordState> {
  const parsed = emailSchema.safeParse(formData.get("email"));
  if (!parsed.success) {
    return { status: "error", error: parsed.error.issues[0]?.message ?? "Enter a valid email address." };
  }
  const email = parsed.data;

  const ip = await getClientIp();
  const limit = rateLimit(`password-reset:${email}:${ip}`, RESET_LIMIT, RESET_WINDOW_MS);
  if (!limit.allowed) {
    return { status: "error", error: "Too many reset attempts. Try again in a while." };
  }

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    return { status: "error", error: "No account found with that email address." };
  }

  const passwordHash = await bcrypt.hash(DEFAULT_RESET_PASSWORD, 12);
  await prisma.user.update({ where: { id: user.id }, data: { passwordHash } });

  return { status: "success" };
}
