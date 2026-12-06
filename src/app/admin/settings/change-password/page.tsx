import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { ArrowLeft } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { PasswordForm } from "@/components/profile/password-form";

export default async function AdminChangePasswordPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/settings/change-password");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  return (
    <div className="w-full px-4 py-12 sm:px-6 lg:px-10">
      <div className="mx-auto max-w-3xl">
        <Link href="/admin/settings" className="flex items-center gap-1.5 text-sm font-medium text-navy-600 hover:text-navy-900">
          <ArrowLeft size={14} />
          Settings
        </Link>

        <h1 className="mt-3 text-2xl font-semibold text-navy-900">Change Password</h1>
        <p className="mt-1 text-sm text-navy-600">
          Signed in as {session.user.name ?? session.user.email}. New password must be at least 8 characters.
        </p>

        <div className="mt-6 rounded-xl border border-navy-100 bg-white p-6 shadow-sm">
          <PasswordForm />
        </div>
      </div>
    </div>
  );
}
