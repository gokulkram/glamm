import { prisma } from "@/lib/prisma";

export async function getGrievanceOfficerContact() {
  const rows = await prisma.appSetting.findMany({
    where: { key: { in: ["grievance_officer_name", "grievance_officer_email", "grievance_officer_phone"] } },
  });
  const byKey = new Map(rows.map((r) => [r.key, r.value]));
  const asString = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);

  return {
    name: asString(byKey.get("grievance_officer_name")),
    email: asString(byKey.get("grievance_officer_email")),
    phone: asString(byKey.get("grievance_officer_phone")),
  };
}
