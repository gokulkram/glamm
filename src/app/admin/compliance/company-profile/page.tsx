import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getSettingStrings, COMPANY_PROFILE_KEYS } from "@/lib/settings";
import { SettingField } from "@/components/admin/setting-field";
import { CompliancePage, SettingsCard } from "@/components/admin/compliance-page";

export default async function CompanyProfilePage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/compliance/company-profile");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const s = await getSettingStrings(COMPANY_PROFILE_KEYS);

  return (
    <CompliancePage
      title="Company Profile"
      intro="The registered business behind this site. The legal name and address print on every invoice."
    >
      <SettingsCard title="Identity">
        <SettingField settingKey="company_legal_name" label="Registered legal name" defaultValue={s.company_legal_name ?? ""} placeholder="e.g. Example Digital Pvt Ltd" />
        <SettingField settingKey="company_brand_name" label="Brand / trade name" defaultValue={s.company_brand_name ?? ""} placeholder="Digital Product Hub" />
        <SettingField settingKey="company_cin" label="CIN / LLPIN / registration number" defaultValue={s.company_cin ?? ""} placeholder="Not set" />
        <SettingField settingKey="company_pan" label="PAN" defaultValue={s.company_pan ?? ""} placeholder="Not set" />
      </SettingsCard>

      <SettingsCard title="Registered office and contact">
        <SettingField settingKey="company_address" label="Registered address" defaultValue={s.company_address ?? ""} placeholder="Street, city, state, PIN" />
        <SettingField settingKey="company_email" label="Contact email" defaultValue={s.company_email ?? ""} placeholder="Not set" />
        <SettingField settingKey="company_phone" label="Contact phone" defaultValue={s.company_phone ?? ""} placeholder="Not set" />
      </SettingsCard>
    </CompliancePage>
  );
}
