import { z } from "zod";

const name = z.string().trim().min(2, "Enter the full name.").max(100);
const email = z.string().trim().toLowerCase().email("Enter a valid email address.");
const mobile = z
  .string()
  .trim()
  .regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number.");
const password = z.string().min(8, "Password must be at least 8 characters.");
const consent = z
  .string()
  .refine((v) => v === "on" || v === "true", { message: "Consent is required to continue." });
const dateOfBirth = z
  .string()
  .optional()
  .or(z.literal(""))
  .transform((v) => (v ? new Date(v) : null));
const gender = z
  .string()
  .optional()
  .or(z.literal(""))
  .transform((v) => (v ? v : null));
const city = z
  .string()
  .trim()
  .max(100)
  .optional()
  .or(z.literal(""))
  .transform((v) => (v ? v : null));
// Absent entirely (field not submitted at all) -> false. Browsers never
// submit an unchecked checkbox, so this is correct only when the checkbox
// itself defaults to unchecked (e.g. showPhotoToOthers).
const checkboxDefaultFalse = z
  .string()
  .optional()
  .transform((v) => v === "on" || v === "true");
// For a checkbox that should default to CHECKED: the field pairs with a
// hidden "off" fallback input in the form, so "off" means an explicit
// uncheck, while truly absent (e.g. a caller that doesn't know this field
// exists at all) still defaults to true.
const checkboxDefaultTrue = z
  .string()
  .optional()
  .transform((v) => (v === undefined ? true : v === "on" || v === "true"));
const chatReachability = z.enum(["LEGS_ONLY", "ALL_COMPANY"]).optional().default("LEGS_ONLY");

export const directEntrySchema = z
  .object({
    name,
    email,
    mobile,
    dateOfBirth,
    gender,
    city,
    showPhotoToOthers: checkboxDefaultFalse,
    showOnlineStatus: checkboxDefaultTrue,
    chatReachability,
    password,
    confirmPassword: z.string(),
    consent,
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export const referralEntrySchema = directEntrySchema.and(
  z.object({ referralCode: z.string().trim().min(3, "Enter a referral code or Member ID.") }),
);

export const memberCreatedSchema = z.object({
  customerName: name,
  customerEmail: email,
  customerMobile: mobile,
  customerDateOfBirth: dateOfBirth,
  customerGender: gender,
  customerCity: city,
  initialPassword: password,
  consent,
});

export type FieldErrors = Record<string, string[]>;
