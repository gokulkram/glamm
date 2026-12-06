"use server";

import { revalidatePath } from "next/cache";
import { getServerSession } from "next-auth";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { validateRegistrationPhoto } from "@/lib/upload-validation";
import { generatePhotoFilename, saveMemberPhoto, deleteMemberPhoto, saveCoverPhoto, deleteCoverPhoto } from "@/lib/public-storage";
import { grantBankDetailsBonusPoints, grantBloodDonorOptInBonusPoints } from "@/lib/points/bonus-rules";
import { PROFILE_BLOOD_GROUPS } from "@/lib/blood-groups";
import { syncProfileBankToWithdrawal } from "@/lib/bank-details";
import { isPlaceholderPhoto, placeholderPhotoUrl } from "@/lib/photo-approval";
import { nomineeFields, checkNomineeComplete, pickNominee } from "@/lib/nominee";
import { isDuplicateAccountError } from "@/lib/registration/member-id";
import type { ProfileActionState } from "@/lib/profile-action-state";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .or(z.literal(""))
    .transform((v) => (v ? v : null));

const optionalPattern = (max: number, pattern: RegExp, message: string) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .or(z.literal(""))
    .refine((v) => !v || pattern.test(v), { message })
    .transform((v) => (v ? v : null));

const personalInfoSchema = z.object({
  address: optionalText(300),
  city: optionalText(100),
  state: optionalText(100),
  pincode: optionalText(20),
  dateOfBirth: z
    .string()
    .optional()
    .or(z.literal(""))
    .transform((v) => (v ? new Date(v) : null)),
  gender: optionalText(30),
  // Blood group is saved from its own tab (updateBloodGroupInfo), not here.
  maritalStatus: optionalText(30),
  bio: optionalText(300),
  statusText: optionalText(100),
});

export async function updatePersonalInfo(
  _prevState: ProfileActionState,
  formData: FormData,
): Promise<ProfileActionState> {
  const session = await getServerSession(authOptions);
  if (!session) return { status: "error", error: "You must be logged in." };

  const parsed = personalInfoSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    return { status: "error", error: parsed.error.issues[0]?.message ?? "Invalid profile data." };
  }

  await prisma.memberProfile.update({
    where: { userId: session.user.id },
    data: parsed.data,
  });

  // Keep the generic placeholder matching the member's gender until a real photo is approved.
  const user = await prisma.user.findUniqueOrThrow({ where: { id: session.user.id }, select: { photoUrl: true } });
  if (isPlaceholderPhoto(user.photoUrl)) {
    await prisma.user.update({ where: { id: session.user.id }, data: { photoUrl: placeholderPhotoUrl(parsed.data.gender) } });
  }

  revalidatePath("/dashboard/profile");
  return { status: "success" };
}

const bloodGroupSchema = z
  .object({
    bloodGroup: optionalText(10),
    availableToDonateBlood: z.enum(["yes", "no"], { message: "Choose Yes or No for donating blood." }),
  })
  .refine((d) => d.availableToDonateBlood === "no" || (!!d.bloodGroup && d.bloodGroup !== "Unknown"), {
    message: "Select your blood group to donate blood.",
  });

/** My Profile → Blood Group tab: blood group and "interested in donating" (Yes/No). */
export async function updateBloodGroupInfo(
  _prevState: ProfileActionState,
  formData: FormData,
): Promise<ProfileActionState> {
  const session = await getServerSession(authOptions);
  if (!session) return { status: "error", error: "You must be logged in." };

  const parsed = bloodGroupSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    return { status: "error", error: parsed.error.issues[0]?.message ?? "Invalid blood group details." };
  }

  // Only the listed groups — or the member's existing older free-text value, kept as-is.
  const { bloodGroup } = parsed.data;
  if (bloodGroup && !(PROFILE_BLOOD_GROUPS as readonly string[]).includes(bloodGroup)) {
    const current = await prisma.memberProfile.findUnique({ where: { userId: session.user.id }, select: { bloodGroup: true } });
    if (current?.bloodGroup !== bloodGroup) return { status: "error", error: "Select a valid blood group." };
  }

  const available = parsed.data.availableToDonateBlood === "yes";
  await prisma.memberProfile.update({
    where: { userId: session.user.id },
    data: { bloodGroup: parsed.data.bloodGroup, availableToDonateBlood: available },
  });
  // Same one-time opt-in reward as the Blood Bank page toggle.
  if (available) await grantBloodDonorOptInBonusPoints(session.user.id);

  revalidatePath("/dashboard/profile");
  revalidatePath("/dashboard/blood-bank");
  return { status: "success" };
}

const educationSchema = z.object({ educationDetails: optionalText(2000) });
const jobSchema = z.object({ jobDetails: optionalText(2000) });
const hobbySchema = z.object({ hobbies: optionalText(2000) });
const familySchema = z.object({ familyDetails: optionalText(2000) });
const sportsSchema = z.object({ sportsDetails: optionalText(2000) });

async function updateProfileField<T extends Record<string, unknown>>(
  schema: z.ZodType<T>,
  formData: FormData,
): Promise<ProfileActionState> {
  const session = await getServerSession(authOptions);
  if (!session) return { status: "error", error: "You must be logged in." };

  const parsed = schema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    return { status: "error", error: parsed.error.issues[0]?.message ?? "Invalid data." };
  }

  await prisma.memberProfile.update({ where: { userId: session.user.id }, data: parsed.data });
  revalidatePath("/dashboard/profile");
  return { status: "success" };
}

export async function updateEducationInfo(_prevState: ProfileActionState, formData: FormData) {
  return updateProfileField(educationSchema, formData);
}
export async function updateJobInfo(_prevState: ProfileActionState, formData: FormData) {
  return updateProfileField(jobSchema, formData);
}
export async function updateHobbyInfo(_prevState: ProfileActionState, formData: FormData) {
  return updateProfileField(hobbySchema, formData);
}
export async function updateFamilyInfo(_prevState: ProfileActionState, formData: FormData) {
  return updateProfileField(familySchema, formData);
}
export async function updateSportsInfo(_prevState: ProfileActionState, formData: FormData) {
  return updateProfileField(sportsSchema, formData);
}

const nomineeSchema = z.object(nomineeFields).superRefine(checkNomineeComplete);

export async function updateNomineeDetails(
  _prevState: ProfileActionState,
  formData: FormData,
): Promise<ProfileActionState> {
  const session = await getServerSession(authOptions);
  if (!session) return { status: "error", error: "You must be logged in." };

  const parsed = nomineeSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    return { status: "error", error: parsed.error.issues[0]?.message ?? "Invalid nominee details." };
  }

  await prisma.memberProfile.update({ where: { userId: session.user.id }, data: pickNominee(parsed.data) });
  revalidatePath("/dashboard/profile");
  return { status: "success" };
}

const bankDetailsSchema = z.object({
  bankAccountHolderName: optionalText(100),
  bankName: optionalText(100),
  bankAccountNumber: optionalPattern(20, /^\d{9,18}$/, "Enter a valid bank account number (9–18 digits)."),
  bankIfscCode: optionalPattern(11, /^[A-Za-z]{4}0[A-Za-z0-9]{6}$/, "Enter a valid 11-character IFSC code.").transform(
    (v) => (v ? v.toUpperCase() : v),
  ),
  bankBranchName: optionalText(100),
});

export async function updateBankDetails(
  _prevState: ProfileActionState,
  formData: FormData,
): Promise<ProfileActionState> {
  const session = await getServerSession(authOptions);
  if (!session) return { status: "error", error: "You must be logged in." };

  const parsed = bankDetailsSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    return { status: "error", error: parsed.error.issues[0]?.message ?? "Invalid bank details." };
  }

  await prisma.memberProfile.update({ where: { userId: session.user.id }, data: parsed.data });
  await grantBankDetailsBonusPoints(session.user.id);
  // Keep the withdrawal bank account the same as the profile (when all fields are filled in).
  await syncProfileBankToWithdrawal(session.user.id);

  revalidatePath("/dashboard/profile");
  revalidatePath("/dashboard/withdrawals");
  return { status: "success" };
}

const contactDetailsSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address."),
  mobile: z
    .string()
    .trim()
    .regex(/^\d{10,15}$/, "Enter a valid mobile number (10–15 digits)."),
});

export async function updateContactDetails(
  _prevState: ProfileActionState,
  formData: FormData,
): Promise<ProfileActionState> {
  const session = await getServerSession(authOptions);
  if (!session) return { status: "error", error: "You must be logged in." };

  const parsed = contactDetailsSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    return { status: "error", error: parsed.error.issues[0]?.message ?? "Invalid contact details." };
  }

  try {
    await prisma.user.update({ where: { id: session.user.id }, data: parsed.data });
  } catch (error) {
    if (isDuplicateAccountError(error)) {
      return { status: "error", error: "That email or mobile number is already in use by another account." };
    }
    throw error;
  }

  revalidatePath("/dashboard/profile");
  return { status: "success" };
}

// Absent entirely -> false (photo visibility defaults to off).
const checkboxDefaultFalse = z
  .string()
  .optional()
  .transform((v) => v === "on" || v === "true");
// Pairs with a hidden "off" fallback input — see ChatSettingsField.
const checkboxDefaultTrue = z
  .string()
  .optional()
  .transform((v) => (v === undefined ? true : v === "on" || v === "true"));

const privacySettingsSchema = z.object({
  showPhotoToOthers: checkboxDefaultFalse,
  showOnlineStatus: checkboxDefaultTrue,
  readReceiptsEnabled: checkboxDefaultTrue,
  chatReachability: z.enum(["LEGS_ONLY", "ALL_COMPANY"]).optional().default("LEGS_ONLY"),
  showPhotoInLevelChart: checkboxDefaultTrue,
  showMobileInLevelChart: checkboxDefaultTrue,
});

export async function updatePrivacySettings(
  _prevState: ProfileActionState,
  formData: FormData,
): Promise<ProfileActionState> {
  const session = await getServerSession(authOptions);
  if (!session) return { status: "error", error: "You must be logged in." };

  const parsed = privacySettingsSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    return { status: "error", error: parsed.error.issues[0]?.message ?? "Invalid settings." };
  }

  await prisma.memberProfile.update({
    where: { userId: session.user.id },
    data: parsed.data,
  });

  revalidatePath("/dashboard/profile");
  return { status: "success" };
}

export async function updateProfilePhoto(
  _prevState: ProfileActionState,
  formData: FormData,
): Promise<ProfileActionState> {
  const session = await getServerSession(authOptions);
  if (!session) return { status: "error", error: "You must be logged in." };

  const photo = formData.get("photo");
  if (!(photo instanceof File) || photo.size === 0) {
    return { status: "error", error: "Select a photo." };
  }
  const photoError = validateRegistrationPhoto(photo);
  if (photoError) return { status: "error", error: photoError };

  const filename = generatePhotoFilename(photo.name);
  const buffer = Buffer.from(await photo.arrayBuffer());
  const newPhotoUrl = await saveMemberPhoto(filename, buffer);

  // The new photo waits for admin approval; the current approved photo (or
  // placeholder) stays visible until then. A still-unreviewed earlier upload
  // is replaced.
  const existing = await prisma.user.findUniqueOrThrow({
    where: { id: session.user.id },
    select: { pendingPhotoUrl: true },
  });
  await prisma.user.update({
    where: { id: session.user.id },
    data: { pendingPhotoUrl: newPhotoUrl, photoSubmittedAt: new Date(), photoRejectionReason: null },
  });
  await deleteMemberPhoto(existing.pendingPhotoUrl);

  revalidatePath("/dashboard/profile");
  return { status: "success" };
}

export async function updateCoverPhotoAction(
  _prevState: ProfileActionState,
  formData: FormData,
): Promise<ProfileActionState> {
  const session = await getServerSession(authOptions);
  if (!session) return { status: "error", error: "You must be logged in." };

  const photo = formData.get("coverPhoto");
  if (!(photo instanceof File) || photo.size === 0) {
    return { status: "error", error: "Select a photo." };
  }
  const photoError = validateRegistrationPhoto(photo);
  if (photoError) return { status: "error", error: photoError };

  const filename = generatePhotoFilename(photo.name);
  const buffer = Buffer.from(await photo.arrayBuffer());
  const newCoverPhotoUrl = await saveCoverPhoto(filename, buffer);

  const existing = await prisma.memberProfile.findUniqueOrThrow({
    where: { userId: session.user.id },
    select: { pendingCoverPhotoUrl: true },
  });
  await prisma.memberProfile.update({
    where: { userId: session.user.id },
    data: { pendingCoverPhotoUrl: newCoverPhotoUrl, coverPhotoSubmittedAt: new Date(), coverPhotoRejectionReason: null },
  });
  await deleteCoverPhoto(existing.pendingCoverPhotoUrl);

  revalidatePath("/dashboard/profile");
  return { status: "success" };
}

const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password."),
    newPassword: z.string().min(8, "New password must be at least 8 characters."),
    confirmPassword: z.string().min(1, "Confirm your new password."),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "New password and confirmation do not match.",
    path: ["confirmPassword"],
  });

export async function changeOwnPassword(
  _prevState: ProfileActionState,
  formData: FormData,
): Promise<ProfileActionState> {
  const session = await getServerSession(authOptions);
  if (!session) return { status: "error", error: "You must be logged in." };

  const parsed = passwordSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    return { status: "error", error: parsed.error.issues[0]?.message ?? "Invalid input." };
  }

  const user = await prisma.user.findUniqueOrThrow({ where: { id: session.user.id } });
  const matches = await bcrypt.compare(parsed.data.currentPassword, user.passwordHash);
  if (!matches) {
    return { status: "error", error: "Current password is incorrect." };
  }

  const passwordHash = await bcrypt.hash(parsed.data.newPassword, 12);
  await prisma.user.update({ where: { id: user.id }, data: { passwordHash } });

  return { status: "success" };
}
