import { prisma } from "@/lib/prisma";
import { isRazorpayConfigured } from "@/lib/razorpay";
import { getSettingStrings, COMPANY_PROFILE_KEYS, GST_INVOICE_KEYS, COPYRIGHT_KEYS } from "@/lib/settings";

export const ACCOUNT_DELETION_SUBJECT = "Account deletion request";

export type CheckStatus = "pass" | "warn" | "fail";

export type ComplianceCheck = {
  area: string;
  label: string;
  status: CheckStatus;
  detail: string;
  fixHref: string;
};

const DAY = 24 * 60 * 60 * 1000;

/**
 * A self-check against the basics an Indian e-commerce/direct-selling site is
 * expected to have in place. It reports what the app can see in its own data —
 * it is a to-do list, not legal advice or a certificate of compliance.
 */
export async function runComplianceAudit(): Promise<ComplianceCheck[]> {
  const now = Date.now();
  const [settings, grievance, unacknowledged, overdueComplaints, overdueDeletions, staleRefunds, lastBackup] =
    await Promise.all([
      getSettingStrings([...COMPANY_PROFILE_KEYS, ...GST_INVOICE_KEYS, ...COPYRIGHT_KEYS]),
      getSettingStrings(["grievance_officer_name", "grievance_officer_email", "grievance_officer_phone"]),
      prisma.supportTicket.count({
        where: { type: "COMPLAINT", status: "OPEN", responses: { none: {} }, createdAt: { lt: new Date(now - 2 * DAY) } },
      }),
      prisma.supportTicket.count({
        where: { type: "COMPLAINT", status: { in: ["OPEN", "IN_PROGRESS"] }, createdAt: { lt: new Date(now - 30 * DAY) } },
      }),
      prisma.supportTicket.count({
        where: {
          subject: ACCOUNT_DELETION_SUBJECT,
          status: { in: ["OPEN", "IN_PROGRESS"] },
          createdAt: { lt: new Date(now - 30 * DAY) },
        },
      }),
      prisma.refund.count({ where: { status: "REQUESTED", createdAt: { lt: new Date(now - 7 * DAY) } } }),
      prisma.databaseBackupLog.findFirst({ where: { status: "SUCCESS" }, orderBy: { createdAt: "desc" } }),
    ]);

  const missing = (keys: string[], labels: Record<string, string>, source: Record<string, string | null>) =>
    keys.filter((k) => !source[k]).map((k) => labels[k]);

  const companyMissing = missing(
    ["company_legal_name", "company_address", "company_email", "company_phone"],
    { company_legal_name: "legal name", company_address: "address", company_email: "email", company_phone: "phone" },
    settings,
  );
  const grievanceMissing = missing(
    ["grievance_officer_name", "grievance_officer_email", "grievance_officer_phone"],
    { grievance_officer_name: "name", grievance_officer_email: "email", grievance_officer_phone: "phone" },
    grievance,
  );

  const backupAgeDays = lastBackup ? Math.floor((now - lastBackup.createdAt.getTime()) / DAY) : null;

  return [
    {
      area: "Company",
      label: "Company details published",
      status: companyMissing.length === 0 ? "pass" : "fail",
      detail: companyMissing.length === 0 ? "Legal name, address, email and phone are set." : `Missing: ${companyMissing.join(", ")}.`,
      fixHref: "/admin/compliance/company-profile",
    },
    {
      area: "Grievance",
      label: "Grievance officer named",
      status: grievanceMissing.length === 0 ? "pass" : "fail",
      detail:
        grievanceMissing.length === 0
          ? "Name, email and phone are shown on the public pages."
          : `Missing: ${grievanceMissing.join(", ")}. Public pages show "not yet configured".`,
      fixHref: "/admin/compliance/grievance-officer",
    },
    {
      area: "Grievance",
      label: "Complaints acknowledged within 48 hours",
      status: unacknowledged === 0 ? "pass" : "fail",
      detail: unacknowledged === 0 ? "No open complaint has gone 48 hours without a reply." : `${unacknowledged} open complaint(s) older than 48 hours with no reply.`,
      fixHref: "/admin/tickets/all?type=COMPLAINT&status=OPEN",
    },
    {
      area: "Grievance",
      label: "Complaints resolved within 30 days",
      status: overdueComplaints === 0 ? "pass" : "fail",
      detail: overdueComplaints === 0 ? "No complaint has been open for more than 30 days." : `${overdueComplaints} complaint(s) still open after 30 days.`,
      fixHref: "/admin/tickets/all?type=COMPLAINT&status=ACTIVE",
    },
    {
      area: "Tax",
      label: "GSTIN on invoices",
      status: settings.gst_gstin ? "pass" : "warn",
      detail: settings.gst_gstin ? `Invoices show GSTIN ${settings.gst_gstin}.` : "No GSTIN set. Needed if the business is GST-registered.",
      fixHref: "/admin/compliance/gst-invoice",
    },
    {
      area: "Payments",
      label: "Refund requests handled within 7 days",
      status: staleRefunds === 0 ? "pass" : "warn",
      detail: staleRefunds === 0 ? "No refund request is waiting more than 7 days." : `${staleRefunds} refund request(s) waiting more than 7 days.`,
      fixHref: "/admin/payment-management/refunds",
    },
    {
      area: "Payments",
      label: "Payment gateway configured",
      status: isRazorpayConfigured() ? "pass" : "warn",
      detail: isRazorpayConfigured() ? "Razorpay keys are set." : "Razorpay keys are not set; online payments are off.",
      fixHref: "/admin/settings/configuration",
    },
    {
      area: "Privacy",
      label: "Account deletion requests answered within 30 days",
      status: overdueDeletions === 0 ? "pass" : "fail",
      detail: overdueDeletions === 0 ? "No deletion request has waited more than 30 days." : `${overdueDeletions} deletion request(s) waiting more than 30 days.`,
      fixHref: "/admin/compliance/privacy",
    },
    {
      area: "Privacy",
      label: "Site served over HTTPS",
      status: process.env.NEXTAUTH_URL?.startsWith("https://") ? "pass" : "warn",
      detail: process.env.NEXTAUTH_URL?.startsWith("https://")
        ? "Site URL uses HTTPS."
        : `Site URL is ${process.env.NEXTAUTH_URL ?? "not set"}. Use HTTPS in production.`,
      fixHref: "/admin/settings/configuration",
    },
    {
      area: "Data",
      label: "Recent database backup",
      status: backupAgeDays !== null && backupAgeDays <= 7 ? "pass" : "warn",
      detail: backupAgeDays === null ? "No successful backup on record." : `Last successful backup ${backupAgeDays} day(s) ago.`,
      fixHref: "/admin/security-administration/backup-history",
    },
    {
      area: "Copyright",
      label: "Copyright owner and takedown contact",
      status: settings.copyright_owner_name && settings.copyright_contact_email ? "pass" : "warn",
      detail:
        settings.copyright_owner_name && settings.copyright_contact_email
          ? `© ${settings.copyright_owner_name}; notices go to ${settings.copyright_contact_email}.`
          : "Owner name or takedown email not set.",
      fixHref: "/admin/compliance/copyright",
    },
  ];
}
