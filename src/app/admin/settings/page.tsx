import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SettingField } from "@/components/admin/setting-field";

function settingValueToString(value: unknown): string {
  if (typeof value === "string") return value;
  if (typeof value === "number") return String(value);
  return "";
}

export default async function AdminSettingsPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/settings");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const settings = await prisma.appSetting.findMany();
  const byKey = new Map(settings.map((s) => [s.key, s.value]));

  return (
    <div className="w-full px-4 py-12 sm:px-6 lg:px-10">
      <div className="mx-auto max-w-2xl text-center">
        <h1 className="text-2xl font-semibold text-navy-900">Settings</h1>

        <div className="mt-6 space-y-6 rounded-xl border border-navy-100 bg-white p-6 text-left shadow-sm">
          <h2 className="text-sm font-semibold text-navy-900">Business</h2>
          <SettingField
            settingKey="registration_order_amount_inr"
            label="Registration / product order amount (INR)"
            defaultValue={settingValueToString(byKey.get("registration_order_amount_inr") ?? 300)}
          />
        </div>

        <div className="mt-6 space-y-6 rounded-xl border border-navy-100 bg-white p-6 text-left shadow-sm">
          <h2 className="text-sm font-semibold text-navy-900">
            Grievance officer (Consumer Protection E-Commerce Rules contact)
          </h2>
          <p className="text-sm text-navy-600">
            Indian e-commerce/consumer-protection rules require a published grievance officer
            name and contact. I can&apos;t fill this in for you — it must be a real person at
            your business. Until set, the public pages show a clear &quot;not yet configured&quot;
            notice instead of a fabricated contact.
          </p>
          <SettingField
            settingKey="grievance_officer_name"
            label="Name"
            defaultValue={settingValueToString(byKey.get("grievance_officer_name"))}
            placeholder="Not yet configured"
          />
          <SettingField
            settingKey="grievance_officer_email"
            label="Email"
            defaultValue={settingValueToString(byKey.get("grievance_officer_email"))}
            placeholder="Not yet configured"
          />
          <SettingField
            settingKey="grievance_officer_phone"
            label="Phone"
            defaultValue={settingValueToString(byKey.get("grievance_officer_phone"))}
            placeholder="Not yet configured"
          />
        </div>
      </div>
    </div>
  );
}
