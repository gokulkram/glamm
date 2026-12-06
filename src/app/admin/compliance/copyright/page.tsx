import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getSettingStrings, COPYRIGHT_KEYS } from "@/lib/settings";
import { SettingField } from "@/components/admin/setting-field";
import { CompliancePage, SettingsCard } from "@/components/admin/compliance-page";

export default async function CopyrightManagementPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/compliance/copyright");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const s = await getSettingStrings(COPYRIGHT_KEYS);
  const year = new Date().getFullYear();

  return (
    <CompliancePage
      title="Copyright Management"
      intro="Who owns the site and its digital products, and where infringement notices should go."
    >
      <SettingsCard title="Footer notice">
        <SettingField settingKey="copyright_owner_name" label="Copyright owner" defaultValue={s.copyright_owner_name ?? ""} placeholder="Digital Product Hub" />
        <SettingField settingKey="copyright_notice" label="Notice text after the owner name" defaultValue={s.copyright_notice ?? ""} placeholder="All rights reserved." />
        <div className="rounded-lg bg-navy-50 px-4 py-3 text-xs text-navy-600">
          Footer preview: © {year} {s.copyright_owner_name ?? "Digital Product Hub"}. {s.copyright_notice ?? "All rights reserved."}
        </div>
      </SettingsCard>

      <SettingsCard title="Takedown contact">
        <p className="text-sm text-navy-600">
          The email address rights holders use to report content that infringes their copyright.
          It is shown in the site footer.
        </p>
        <SettingField settingKey="copyright_contact_email" label="Copyright / takedown email" defaultValue={s.copyright_contact_email ?? ""} placeholder="Not set" />
      </SettingsCard>
    </CompliancePage>
  );
}
