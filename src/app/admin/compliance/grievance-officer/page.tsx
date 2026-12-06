import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getGrievanceOfficerContact } from "@/lib/settings";
import { SettingField } from "@/components/admin/setting-field";
import { CompliancePage, SettingsCard } from "@/components/admin/compliance-page";

export default async function GrievanceOfficerPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/compliance/grievance-officer");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const officer = await getGrievanceOfficerContact();

  return (
    <CompliancePage
      title="Grievance Officer"
      intro="Indian consumer-protection (e-commerce) rules require a named grievance officer with contact details on the site."
    >
      <SettingsCard>
        <p className="text-sm text-navy-600">
          This must be a real person at your business. Until all three fields are set, the public
          pages show a clear &quot;not yet configured&quot; notice instead of a made-up contact.
          Complaints should be acknowledged within 48 hours and resolved within one month.
        </p>
        <SettingField settingKey="grievance_officer_name" label="Name" defaultValue={officer.name ?? ""} placeholder="Not yet configured" />
        <SettingField settingKey="grievance_officer_email" label="Email" defaultValue={officer.email ?? ""} placeholder="Not yet configured" />
        <SettingField settingKey="grievance_officer_phone" label="Phone" defaultValue={officer.phone ?? ""} placeholder="Not yet configured" />
      </SettingsCard>
    </CompliancePage>
  );
}
