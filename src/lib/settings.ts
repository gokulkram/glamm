import { prisma } from "@/lib/prisma";
import { AUTO_ACTIVATE_NEW_MEMBERS_KEY } from "@/lib/settings-keys";

const asString = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);

/** Reads several AppSetting rows at once; blank or missing values come back as null. */
export async function getSettingStrings<K extends string>(keys: readonly K[]): Promise<Record<K, string | null>> {
  const rows = await prisma.appSetting.findMany({ where: { key: { in: [...keys] } } });
  const byKey = new Map(rows.map((r) => [r.key, r.value]));
  return Object.fromEntries(keys.map((k) => [k, asString(byKey.get(k))])) as Record<K, string | null>;
}

export async function getGrievanceOfficerContact() {
  const s = await getSettingStrings(["grievance_officer_name", "grievance_officer_email", "grievance_officer_phone"]);
  return {
    name: s.grievance_officer_name,
    email: s.grievance_officer_email,
    phone: s.grievance_officer_phone,
  };
}

export { AUTO_ACTIVATE_NEW_MEMBERS_KEY };

export async function isAutoActivateNewMembers(): Promise<boolean> {
  const s = await getSettingStrings([AUTO_ACTIVATE_NEW_MEMBERS_KEY]);
  return s[AUTO_ACTIVATE_NEW_MEMBERS_KEY] === "true";
}

/**
 * Status a newly registered account starts with. Every registration is only
 * successful once its payment is completed, so new accounts always start
 * PENDING; markOrderPaid activates them when the payment is verified. (The old
 * "auto activate new registrations" setting is no longer applied.)
 */
export async function getNewMemberStatus(): Promise<"ACTIVE" | "PENDING"> {
  return "PENDING";
}

export const COMPANY_PROFILE_KEYS = [
  "company_legal_name",
  "company_brand_name",
  "company_cin",
  "company_pan",
  "company_address",
  "company_email",
  "company_phone",
] as const;

export const GST_INVOICE_KEYS = ["gst_gstin", "gst_sac_code", "gst_rate_percent", "invoice_footer_note"] as const;

export const COPYRIGHT_KEYS = ["copyright_owner_name", "copyright_contact_email", "copyright_notice"] as const;
