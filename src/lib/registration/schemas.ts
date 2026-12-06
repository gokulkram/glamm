import { z } from "zod";

/** Names are saved in CAPITAL letters on every registration form (see UppercaseNameInput). */
export const capitalName = z
  .string()
  .trim()
  .min(2, "Enter the full name.")
  .max(100)
  .transform((v) => v.toUpperCase());
const name = capitalName;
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
const bloodGroup = z
  .string()
  .optional()
  .or(z.literal(""))
  .transform((v) => (v ? v : null));
// Submitted via two radio buttons (always one checked), not a checkbox —
// so this is always "on" or "off", never absent.
const availableToDonateBlood = z
  .string()
  .optional()
  .transform((v) => v === "on" || v === "true");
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
    bloodGroup,
    availableToDonateBlood,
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
  })
  .refine((data) => !data.availableToDonateBlood || !!data.bloodGroup, {
    message: "Select your blood group to register as a blood donor.",
    path: ["bloodGroup"],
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
