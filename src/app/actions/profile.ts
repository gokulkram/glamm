"use server";

import { revalidatePath } from "next/cache";
import { getServerSession } from "next-auth";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { validateRegistrationPhoto } from "@/lib/upload-validation";
import { generatePhotoFilename, saveMemberPhoto, deleteMemberPhoto } from "@/lib/public-storage";
import { grantBankDetailsBonusPoints } from "@/lib/points/bonus-rules";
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
  name: z.string().trim().min(2, "Name is too short.").max(100),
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
  bloodGroup: optionalText(10),
  maritalStatus: optionalText(30),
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

  const { name, ...profileFields } = parsed.data;

  await prisma.user.update({ where: { id: session.user.id }, data: { name } });
  await prisma.memberProfile.update({
    where: { userId: session.user.id },
    data: profileFields,
  });

  revalidatePath("/dashboard/profile");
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

  revalidatePath("/dashboard/profile");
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
  chatReachability: z.enum(["LEGS_ONLY", "ALL_COMPANY"]).optional().default("LEGS_ONLY"),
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

  const existing = await prisma.user.findUniqueOrThrow({
    where: { id: session.user.id },
    select: { photoUrl: true },
  });
  await prisma.user.update({ where: { id: session.user.id }, data: { photoUrl: newPhotoUrl } });
  await deleteMemberPhoto(existing.photoUrl);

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
