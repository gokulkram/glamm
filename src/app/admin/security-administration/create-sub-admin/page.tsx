import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { ArrowLeft } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { CreateSubAdminForm } from "@/components/admin/create-sub-admin-form";

export default async function CreateSubAdminPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/security-administration/create-sub-admin");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  return (
    <div className="mx-auto max-w-lg px-4 py-12 sm:px-6">
      <Link href="/admin/security-administration" className="flex items-center gap-1.5 text-sm font-medium text-navy-600 hover:text-navy-900">
        <ArrowLeft size={14} />
        Security & Administration
      </Link>

      <h1 className="mt-3 text-2xl font-semibold text-navy-900">Create Sub Admin</h1>
      <p className="mt-1 text-sm text-navy-600">
        A sub admin has full access to the admin panel, identical to a super admin — there is no
        restricted/limited admin role yet. Share the temporary password with them directly and ask
        them to change it after logging in.
      </p>

      <div className="mt-6 rounded-xl border border-navy-100 bg-white p-6 shadow-sm">
        <CreateSubAdminForm />
      </div>
    </div>
  );
}
