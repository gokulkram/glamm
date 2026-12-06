import { z } from "zod";

export const NOMINEE_RELATIONSHIPS = [
  "Father",
  "Mother",
  "Spouse",
  "Son",
  "Daughter",
  "Brother",
  "Sister",
  "Grandfather",
  "Grandmother",
  "Grandson",
  "Granddaughter",
  "Guardian",
  "Other",
] as const;

const blankToNull = (v: string | undefined) => (v && v.trim() ? v.trim() : null);

/**
 * Nominee details. The whole section is optional, but once any nominee detail
 * is entered, the name and relationship become required.
 */
export const nomineeFields = {
  nomineeName: z.string().max(100).optional().transform(blankToNull),
  nomineeRelationship: z
    .string()
    .optional()
    .transform(blankToNull)
    .refine((v) => v === null || (NOMINEE_RELATIONSHIPS as readonly string[]).includes(v), {
      message: "Choose a relationship from the list.",
    }),
  nomineeDateOfBirth: z
    .string()
    .optional()
    .transform(blankToNull)
    .refine((v) => v === null || !Number.isNaN(new Date(v).getTime()), { message: "Enter a valid date." })
    .refine((v) => v === null || new Date(v) <= new Date(), { message: "Date of birth can't be in the future." })
    .transform((v) => (v ? new Date(v) : null)),
};

type NomineeInput = { nomineeName: string | null; nomineeRelationship: string | null; nomineeDateOfBirth: Date | null };

/** The nominee columns to store on MemberProfile, from parsed form data. */
export function pickNominee(data: NomineeInput) {
  return {
    nomineeName: data.nomineeName,
    nomineeRelationship: data.nomineeRelationship,
    nomineeDateOfBirth: data.nomineeDateOfBirth,
  };
}

export function checkNomineeComplete(data: NomineeInput, ctx: z.RefinementCtx) {
  const anyGiven = data.nomineeName || data.nomineeRelationship || data.nomineeDateOfBirth;
  if (!anyGiven) return;
  if (!data.nomineeName || data.nomineeName.length < 2) {
    ctx.addIssue({ code: "custom", path: ["nomineeName"], message: "Enter the nominee's full name." });
  }
  if (!data.nomineeRelationship) {
    ctx.addIssue({ code: "custom", path: ["nomineeRelationship"], message: "Choose the nominee's relationship to you." });
  }
}

export function ageFromDate(dob: Date | null | undefined): number | null {
  if (!dob) return null;
  const today = new Date();
  let age = today.getFullYear() - dob.getFullYear();
  const m = today.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) age--;
  return age >= 0 ? age : null;
}
