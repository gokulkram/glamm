"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { recordMemberPayment } from "@/lib/member-payments";
import { logAdminAction } from "@/lib/admin/audit";
import type { MemberPaymentActionState } from "@/lib/member-payments-action-state";

const recordPaymentSchema = z.object({
  memberId: z.string().trim().min(3, "Enter the member's Member ID.").max(30),
  amount: z.coerce.number({ message: "Enter a valid amount." }).positive("Amount must be greater than 0."),
  transactionId: z.string().trim().min(1, "Enter the transaction ID.").max(100),
  transactionDate: z.string().min(1, "Select the transaction date."),
  note: z.string().trim().max(300).optional().or(z.literal("")),
});

export async function recordMemberPaymentAction(
  _prevState: MemberPaymentActionState,
  formData: FormData,
): Promise<MemberPaymentActionState> {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/payments");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const values: Record<string, string> = {};
  for (const [key, value] of formData.entries()) {
    if (typeof value === "string") values[key] = value;
  }

  const parsed = recordPaymentSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    return {
      status: "error",
      error: "Please fix the errors below.",
      fieldErrors: parsed.error.flatten().fieldErrors,
      values,
    };
  }

  try {
    const payment = await recordMemberPayment({
      recordedById: session.user.id,
      memberId: parsed.data.memberId,
      amount: parsed.data.amount,
      transactionId: parsed.data.transactionId,
      transactionDate: new Date(parsed.data.transactionDate),
      note: parsed.data.note || null,
    });

    await logAdminAction({
      actorId: session.user.id,
      action: "RECORD_MEMBER_PAYMENT",
      targetType: "MemberPayment",
      targetId: payment.id,
      metadata: { memberId: parsed.data.memberId, amount: parsed.data.amount, transactionId: parsed.data.transactionId },
    });

    revalidatePath("/admin/payments");
    revalidatePath("/dashboard/payments");
    return { status: "success" };
  } catch (error) {
    return {
      status: "error",
      error: error instanceof Error ? error.message : "Could not record this payment.",
      values,
    };
  }
}
