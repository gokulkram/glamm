// Plain constants (no Prisma import) so both server and client components can use them.

/** Specific blood groups — used for blood requests and donor search. */
export const BLOOD_GROUPS = ["A1+", "A1-", "A2+", "A2-", "A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"] as const;
export type BloodGroup = (typeof BLOOD_GROUPS)[number];

/** Choices for a member's own blood group (registration / profile), including "Unknown". */
export const PROFILE_BLOOD_GROUPS = [...BLOOD_GROUPS, "Unknown"] as const;
