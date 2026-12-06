import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { ArrowLeft } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SettingField } from "@/components/admin/setting-field";

function settingValueToString(value: unknown): string {
  if (typeof value === "string") return value;
  if (typeof value === "number") return String(value);
  return "";
}

export default async function AdminGeneralSettingsPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/settings/general");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const settings = await prisma.appSetting.findMany();
  const byKey = new Map(settings.map((s) => [s.key, s.value]));

  return (
    <div className="w-full px-4 py-12 sm:px-6 lg:px-10">
      <div className="mx-auto max-w-2xl">
        <Link href="/admin/settings" className="flex items-center gap-1.5 text-sm font-medium text-navy-600 hover:text-navy-900">
          <ArrowLeft size={14} />
          Settings
        </Link>

        <h1 className="mt-3 text-2xl font-semibold text-navy-900">General Settings</h1>

        <div className="mt-6 space-y-6 rounded-xl border border-navy-100 bg-white p-6 shadow-sm">
          <h2 className="text-sm font-semibold text-navy-900">Business</h2>
          <SettingField
            settingKey="registration_order_amount_inr"
            label="Registration / product order amount (INR)"
            defaultValue={settingValueToString(byKey.get("registration_order_amount_inr") ?? 300)}
          />
        </div>

        <p className="mt-6 text-sm text-navy-600">
          Company details, grievance officer, GST and copyright settings are under{" "}
          <Link href="/admin/compliance" className="font-medium text-indigo-600 hover:underline">
            Compliance
          </Link>
          .
        </p>
      </div>
    </div>
  );
}
