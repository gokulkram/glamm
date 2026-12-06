"use server";

import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createUserWithUniqueMemberId, isDuplicateAccountError } from "@/lib/registration/member-id";
import { generateOrderNumber, getRegistrationOrderAmountInr } from "@/lib/registration/order";
import {
  directEntrySchema,
  memberCreatedSchema,
  referralEntrySchema,
} from "@/lib/registration/schemas";
import { maskName } from "@/lib/registration/mask";
import { placeUnderSponsor } from "@/lib/tree/placement";
import { placeReEntryAsNewRoot, placeReEntryUnderPlacement } from "@/lib/reentry/placement";
import { resolveReEntryTargetByMemberId, isValidReEntryTargetForViewer } from "@/lib/reentry/candidates";
import { grantDirectRegistrationSilverPoints } from "@/lib/points/direct-registration";
import { grantGoldenRowCompletionPoint } from "@/lib/points/golden-row-completion";
import { grantNineTierJourneySilverPoints, grantNineTierJourneyBonusPoints } from "@/lib/points/nine-tier-journey";
import { grantBloodDonorOptInBonusPoints } from "@/lib/points/bonus-rules";
import { sendWelcomeEmail } from "@/lib/mailer";
import { getClientIp, rateLimit } from "@/lib/rate-limit";
import { recordDuplicateReferralAttempt } from "@/lib/registration/referral-tracking";
import { validateRegistrationPhoto } from "@/lib/upload-validation";
import { generatePhotoFilename, saveMemberPhoto } from "@/lib/public-storage";
import { newAccountPhotoFields } from "@/lib/photo-approval";
import { autoLoginUser } from "@/lib/auto-login";
import { getNewMemberStatus } from "@/lib/settings";
import { placeDirectEntryMember } from "@/lib/tree/matching";
import type { ActionState } from "@/lib/registration/types";
import type { AppRole, AppStatus } from "@/types/next-auth";

async function requirePhoto(formData: FormData): Promise<{ photoUrl: string } | { error: string }> {
  const photo = formData.get("photo");
  if (!(photo instanceof File) || photo.size === 0) {
    return { error: "Upload a profile photo." };
  }
  const photoError = validateRegistrationPhoto(photo);
  if (photoError) return { error: photoError };

  const filename = generatePhotoFilename(photo.name);
  const buffer = Buffer.from(await photo.arrayBuffer());
  const photoUrl = await saveMemberPhoto(filename, buffer);
  return { photoUrl };
}

const REGISTRATION_LIMIT = 10;
const REGISTRATION_WINDOW_MS = 60 * 60 * 1000;

function formToObject(formData: FormData) {
  return Object.fromEntries(formData.entries());
}

const SENSITIVE_FIELDS = new Set(["password", "confirmPassword", "initialPassword", "photo"]);

/** Non-sensitive submitted fields, echoed back so a form can restore them after an error. */
function echoValues(formData: FormData): Record<string, string> {
  const values: Record<string, string> = {};
  for (const [key, value] of formData.entries()) {
    if (SENSITIVE_FIELDS.has(key) || typeof value !== "string") continue;
    values[key] = value;
  }
  return values;
}

async function checkRegistrationRateLimit(prefix: string): Promise<ActionState | null> {
  const ip = await getClientIp();
  const limit = rateLimit(`${prefix}:${ip}`, REGISTRATION_LIMIT, REGISTRATION_WINDOW_MS);
  if (!limit.allowed) {
    return {
      status: "error",
      error: "Too many registration attempts from this network. Try again later.",
    };
  }
  return null;
}

export async function registerDirectEntry(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const rateLimitError = await checkRegistrationRateLimit("register-direct");
  if (rateLimitError) return rateLimitError;

  const parsed = directEntrySchema.safeParse(formToObject(formData));
  if (!parsed.success) {
    return {
      status: "error",
      error: "Please fix the errors below.",
      fieldErrors: parsed.error.flatten().fieldErrors,
      values: echoValues(formData),
      submissionId: crypto.randomUUID(),
    };
  }

  const photoResult = await requirePhoto(formData);
  if ("error" in photoResult) {
    return {
      status: "error",
      error: photoResult.error,
      values: echoValues(formData),
      submissionId: crypto.randomUUID(),
    };
  }

  const {
    name,
    email,
    mobile,
    dateOfBirth,
    gender,
    city,
    bloodGroup,
    availableToDonateBlood,
    showPhotoToOthers,
    showOnlineStatus,
    chatReachability,
    password,
  } = parsed.data;
  const passwordHash = await bcrypt.hash(password, 12);
  const amount = await getRegistrationOrderAmountInr();
  const initialStatus = await getNewMemberStatus();

  let orderId: string;
  let registeredUser:
    | { id: string; email: string; name: string; memberId: string; role: AppRole; status: AppStatus }
    | null = null;
  try {
    const user = await createUserWithUniqueMemberId((memberId) => ({
      memberId,
      name,
      email,
      mobile,
      passwordHash,
      ...newAccountPhotoFields(photoResult.photoUrl, gender),
      role: "MEMBER",
      status: initialStatus,
      consentAcceptedAt: new Date(),
      profile: {
        create: {
          referralCode: memberId,
          dateOfBirth,
          gender,
          city,
          bloodGroup,
          availableToDonateBlood,
          showPhotoToOthers,
          showOnlineStatus,
          chatReachability,
        },
      },
      registrations: {
        create: { method: "DIRECT_ENTRY", status: "PENDING" },
      },
    }));
    const registration = user.registrations[0];
    if (!registration) throw new Error("Registration record was not created.");
    registeredUser = { id: user.id, email: user.email, name: user.name, memberId: user.memberId, role: user.role, status: user.status };

    const order = await prisma.order.create({
      data: {
        orderNumber: generateOrderNumber(),
        userId: user.id,
        amount,
        purpose: "REGISTRATION_DIRECT",
        status: "CREATED",
        registration: { connect: { id: registration.id } },
      },
    });
    orderId = order.id;

    // Tree placement is structural bookkeeping, independent of payment
    // status — see src/lib/tree/placement.ts. A Direct Entry member with no
    // sponsor becomes the root of their own subtree (List A on the admin
    // Matching Member page) — unless the admin turned on auto match, in which
    // case they go straight into the first List B member's vacant slot.
    await placeDirectEntryMember(user.id);
    if (availableToDonateBlood) await grantBloodDonorOptInBonusPoints(user.id);
  } catch (error) {
    if (isDuplicateAccountError(error)) {
      return {
        status: "error",
        error: "An account with this email or mobile number already exists. Try logging in instead.",
        values: echoValues(formData),
        submissionId: crypto.randomUUID(),
      };
    }
    throw error;
  }

  return finishSelfRegistration(registeredUser, password, orderId);
}

/**
 * After a Direct or Referral Entry: send the welcome email, then either sign the
 * new person in (they registered themselves) or — when a member is already
 * signed in and registered someone else from their menu — keep that member
 * signed in and show them the new order with its share details.
 */
async function finishSelfRegistration(
  registeredUser: Parameters<typeof autoLoginUser>[0] | null,
  password: string,
  orderId: string,
): Promise<never> {
  // If the session can't be read, behave as before (sign the new person in).
  const current = await getServerSession(authOptions).catch(() => null);
  if (registeredUser) {
    await sendWelcomeEmail({ to: registeredUser.email, name: registeredUser.name, memberId: registeredUser.memberId, password });
    if (current && current.user.id !== registeredUser.id) {
      redirect(`/orders/${orderId}?registered=1`);
    }
    await autoLoginUser(registeredUser);
  }
  redirect(`/orders/${orderId}?registered=1`);
}

export async function lookupReferrer(
  rawCode: string,
): Promise<{ ok: true; memberId: string; maskedName: string } | { ok: false; error: string }> {
  const code = rawCode.trim().toUpperCase();
  if (code.length < 3) return { ok: false, error: "Enter a referral code or Member ID." };

  const referrer = await prisma.user.findUnique({ where: { memberId: code } });
  if (!referrer || referrer.role !== "MEMBER" || referrer.status !== "ACTIVE") {
    return { ok: false, error: "This referral code is not valid or the member is not active." };
  }

  return { ok: true, memberId: referrer.memberId, maskedName: maskName(referrer.name) };
}

export async function registerReferralEntry(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const rateLimitError = await checkRegistrationRateLimit("register-referral");
  if (rateLimitError) return rateLimitError;

  const parsed = referralEntrySchema.safeParse(formToObject(formData));
  if (!parsed.success) {
    return {
      status: "error",
      error: "Please fix the errors below.",
      fieldErrors: parsed.error.flatten().fieldErrors,
      values: echoValues(formData),
      submissionId: crypto.randomUUID(),
    };
  }

  const {
    name,
    email,
    mobile,
    dateOfBirth,
    gender,
    city,
    bloodGroup,
    availableToDonateBlood,
    showPhotoToOthers,
    showOnlineStatus,
    chatReachability,
    password,
    referralCode,
  } = parsed.data;
  const referrerCheck = await lookupReferrer(referralCode);
  if (!referrerCheck.ok) {
    return {
      status: "error",
      error: referrerCheck.error,
      values: echoValues(formData),
      submissionId: crypto.randomUUID(),
    };
  }

  const photoResult = await requirePhoto(formData);
  if ("error" in photoResult) {
    return {
      status: "error",
      error: photoResult.error,
      values: echoValues(formData),
      submissionId: crypto.randomUUID(),
    };
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const amount = await getRegistrationOrderAmountInr();
  const initialStatus = await getNewMemberStatus();

  let orderId: string;
  let registeredUser:
    | { id: string; email: string; name: string; memberId: string; role: AppRole; status: AppStatus }
    | null = null;
  try {
    const referrer = await prisma.user.findUniqueOrThrow({
      where: { memberId: referrerCheck.memberId },
    });

    const user = await createUserWithUniqueMemberId((memberId) => ({
      memberId,
      name,
      email,
      mobile,
      passwordHash,
      ...newAccountPhotoFields(photoResult.photoUrl, gender),
      role: "MEMBER",
      status: initialStatus,
      consentAcceptedAt: new Date(),
      profile: {
        create: {
          referralCode: memberId,
          dateOfBirth,
          gender,
          city,
          bloodGroup,
          availableToDonateBlood,
          showPhotoToOthers,
          showOnlineStatus,
          chatReachability,
        },
      },
      registrations: {
        create: { method: "REFERRAL_ENTRY", status: "PENDING", sponsorId: referrer.id },
      },
      referralReceived: { create: { referrerId: referrer.id } },
    }));
    const registration = user.registrations[0];
    if (!registration) throw new Error("Registration record was not created.");
    registeredUser = { id: user.id, email: user.email, name: user.name, memberId: user.memberId, role: user.role, status: user.status };

    const order = await prisma.order.create({
      data: {
        orderNumber: generateOrderNumber(),
        userId: user.id,
        amount,
        purpose: "REGISTRATION_REFERRAL",
        status: "CREATED",
        registration: { connect: { id: registration.id } },
      },
    });
    orderId = order.id;

    // Attribution (who referred whom) is already recorded above via
    // `referralReceived`. Tree placement is the separate, server-validated
    // structural position — spillover under the sponsor if their 3 direct
    // slots are full. Never trusts a client-submitted parent.
    const newPlacement = await placeUnderSponsor(user.id, referrer.id);
    await grantDirectRegistrationSilverPoints(newPlacement.id);
    await grantGoldenRowCompletionPoint(newPlacement.id);
    await grantNineTierJourneySilverPoints(newPlacement.id);
    await grantNineTierJourneyBonusPoints(newPlacement.id);
    if (availableToDonateBlood) await grantBloodDonorOptInBonusPoints(user.id);
  } catch (error) {
    if (isDuplicateAccountError(error)) {
      await recordDuplicateReferralAttempt(referralCode, email, mobile);
      return {
        status: "error",
        error: "An account with this email or mobile number already exists. Try logging in instead.",
        values: echoValues(formData),
        submissionId: crypto.randomUUID(),
      };
    }
    throw error;
  }

  return finishSelfRegistration(registeredUser, password, orderId);
}

export type ReEntryTarget = { placementId: string } | { memberId: string } | null;

export async function createReRegistrationOrder(target: ReEntryTarget, bonusMobile: string): Promise<ActionState> {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/dashboard/register/re-registration");

  const mobile = bonusMobile.trim();
  if (!/^\d{10,15}$/.test(mobile)) {
    return { status: "error", error: "Enter a valid mobile number (10–15 digits) for bonus points." };
  }

  const existingRegistration = await prisma.registration.findFirst({
    where: { userId: session.user.id },
    orderBy: [{ method: "asc" }, { createdAt: "asc" }],
  });

  if (!existingRegistration) {
    return {
      status: "error",
      error: "No prior registration found on this account. Use Direct Entry instead.",
    };
  }

  // Resolve the chosen re-entry target before writing anything, so a bad
  // target (stale candidate, invalid ID) fails cleanly without leaving a
  // half-created order behind.
  let resolvedPlacementId: string | null = null;
  if (target && "placementId" in target) {
    const valid = await isValidReEntryTargetForViewer(session.user.id, target.placementId);
    if (!valid) {
      return { status: "error", error: "That slot is no longer available. Pick another, or leave it blank." };
    }
    resolvedPlacementId = target.placementId;
  } else if (target && "memberId" in target) {
    const resolved = await resolveReEntryTargetByMemberId(session.user.id, target.memberId);
    if (!resolved.ok) {
      return { status: "error", error: resolved.error };
    }
    resolvedPlacementId = resolved.placementId;
  }

  const amount = await getRegistrationOrderAmountInr();

  const registration = await prisma.registration.create({
    data: {
      userId: session.user.id,
      method: "RE_REGISTRATION",
      status: "PENDING",
      parentRegistrationId: existingRegistration.id,
    },
  });

  const order = await prisma.order.create({
    data: {
      orderNumber: generateOrderNumber(),
      userId: session.user.id,
      amount,
      purpose: "REGISTRATION_RE",
      status: "CREATED",
      bonusMobile: mobile,
      registration: { connect: { id: registration.id } },
    },
  });

  if (resolvedPlacementId) {
    await placeReEntryUnderPlacement(session.user.id, order.id, resolvedPlacementId);
  } else {
    await placeReEntryAsNewRoot(session.user.id, order.id);
  }

  redirect(`/orders/${order.id}`);
}

export async function registerMemberCreated(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/dashboard/register/member-created");
  if (session.user.role !== "MEMBER") {
    return { status: "error", error: "Only registered members can create a customer registration." };
  }

  const parsed = memberCreatedSchema.safeParse(formToObject(formData));
  if (!parsed.success) {
    return {
      status: "error",
      error: "Please fix the errors below.",
      fieldErrors: parsed.error.flatten().fieldErrors,
      values: echoValues(formData),
      submissionId: crypto.randomUUID(),
    };
  }

  const photoResult = await requirePhoto(formData);
  if ("error" in photoResult) {
    return {
      status: "error",
      error: photoResult.error,
      values: echoValues(formData),
      submissionId: crypto.randomUUID(),
    };
  }

  const { customerName, customerEmail, customerMobile, customerDateOfBirth, customerGender, customerCity, initialPassword } = parsed.data;
  const passwordHash = await bcrypt.hash(initialPassword, 12);
  const amount = await getRegistrationOrderAmountInr();
  const initialStatus = await getNewMemberStatus();

  let orderId: string;
  let registeredUser: { email: string; name: string; memberId: string } | null = null;
  try {
    const customer = await createUserWithUniqueMemberId((memberId) => ({
      memberId,
      name: customerName,
      email: customerEmail,
      mobile: customerMobile,
      passwordHash,
      ...newAccountPhotoFields(photoResult.photoUrl, customerGender),
      role: "CUSTOMER",
      status: initialStatus,
      consentAcceptedAt: new Date(),
      profile: {
        create: {
          referralCode: memberId,
          dateOfBirth: customerDateOfBirth,
          gender: customerGender,
          city: customerCity,
        },
      },
      registrations: {
        create: {
          method: "MEMBER_CREATED",
          status: "PENDING",
          sponsorId: session.user.id,
        },
      },
    }));
    const registration = customer.registrations[0];
    if (!registration) throw new Error("Registration record was not created.");
    registeredUser = { email: customer.email, name: customer.name, memberId: customer.memberId };

    const order = await prisma.order.create({
      data: {
        orderNumber: generateOrderNumber(),
        userId: customer.id,
        amount,
        purpose: "REGISTRATION_MEMBER_CREATED",
        status: "CREATED",
        registration: { connect: { id: registration.id } },
      },
    });
    orderId = order.id;
  } catch (error) {
    if (isDuplicateAccountError(error)) {
      return {
        status: "error",
        error: "A customer with this email or mobile number already exists.",
        values: echoValues(formData),
        submissionId: crypto.randomUUID(),
      };
    }
    throw error;
  }

  if (registeredUser) {
    await sendWelcomeEmail({ to: registeredUser.email, name: registeredUser.name, memberId: registeredUser.memberId, password: initialPassword });
  }

  redirect(`/orders/${orderId}?share=1&registered=1`);
}
