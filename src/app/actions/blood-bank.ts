"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import {
  BLOOD_GROUPS,
  setDonorAvailability,
  createBloodRequest,
  respondToBloodRequest,
  acceptDonorResponse,
  markDonationCompleted,
} from "@/lib/blood-bank";
import { grantBloodDonorOptInBonusPoints } from "@/lib/points/bonus-rules";
import type { BloodBankActionState } from "@/lib/blood-bank-action-state";

type ActionResult = { ok: true } | { ok: false; error: string };

export async function setBloodDonorAvailabilityAction(available: boolean): Promise<ActionResult> {
  const session = await getServerSession(authOptions);
  if (!session) return { ok: false, error: "You must be logged in." };

  await setDonorAvailability(session.user.id, available);
  if (available) await grantBloodDonorOptInBonusPoints(session.user.id);
  revalidatePath("/dashboard/blood-bank");
  return { ok: true };
}

const bloodRequestSchema = z.object({
  bloodGroup: z.enum(BLOOD_GROUPS, { message: "Select a blood group." }),
  location: z.string().trim().min(2, "Enter the location where blood is needed.").max(200),
  notes: z.string().trim().max(500).optional().or(z.literal("")),
});

export async function createBloodRequestAction(
  _prevState: BloodBankActionState,
  formData: FormData,
): Promise<BloodBankActionState> {
  const session = await getServerSession(authOptions);
  if (!session) return { status: "error", error: "You must be logged in." };

  const values: Record<string, string> = {};
  for (const [key, value] of formData.entries()) {
    if (typeof value === "string") values[key] = value;
  }

  const parsed = bloodRequestSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    return {
      status: "error",
      error: "Please fix the errors below.",
      fieldErrors: parsed.error.flatten().fieldErrors,
      values,
    };
  }

  await createBloodRequest(session.user.id, parsed.data.bloodGroup, parsed.data.location, parsed.data.notes || null);
  revalidatePath("/dashboard/blood-bank/requests");
  revalidatePath("/dashboard/blood-bank/my-requests");
  return { status: "success" };
}

export async function respondToBloodRequestAction(requestId: string): Promise<ActionResult> {
  const session = await getServerSession(authOptions);
  if (!session) return { ok: false, error: "You must be logged in." };

  try {
    await respondToBloodRequest(session.user.id, requestId);
    revalidatePath("/dashboard/blood-bank/requests");
    return { ok: true };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Could not respond to this request." };
  }
}

export async function acceptDonorAction(responseId: string): Promise<ActionResult> {
  const session = await getServerSession(authOptions);
  if (!session) return { ok: false, error: "You must be logged in." };

  try {
    await acceptDonorResponse(session.user.id, responseId);
    revalidatePath("/dashboard/blood-bank/my-requests");
    return { ok: true };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Could not accept this donor." };
  }
}

export async function markDonatedAction(responseId: string): Promise<ActionResult> {
  const session = await getServerSession(authOptions);
  if (!session) return { ok: false, error: "You must be logged in." };

  try {
    await markDonationCompleted(session.user.id, responseId);
    revalidatePath("/dashboard/blood-bank/my-requests");
    return { ok: true };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Could not mark this donation complete." };
  }
}
