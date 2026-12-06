import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import { authOptions } from "@/lib/auth";

export default async function RolePermissionManagementPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/security-administration/roles-permissions");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <Link href="/admin/security-administration" className="flex items-center gap-1.5 text-sm font-medium text-navy-600 hover:text-navy-900">
        <ArrowLeft size={14} />
        Security & Administration
      </Link>

      <h1 className="mt-3 text-2xl font-semibold text-navy-900">Role & Permission Management</h1>
      <p className="mt-1 text-sm text-navy-600">
        This is a reference page, not a settings form — there is no granular, per-page permission
        system yet. Both admin roles below currently have identical, full access to every page in
        this admin panel.
      </p>

      <div className="mt-6 overflow-hidden rounded-xl border border-navy-100">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
          <thead className="bg-navy-50 text-left text-navy-500">
            <tr>
              <th className="px-4 py-2 font-medium">Role</th>
              <th className="px-4 py-2 font-medium">Admin panel access</th>
              <th className="px-4 py-2 font-medium">Can create sub admins</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-t border-navy-100">
              <td className="px-4 py-2 font-medium text-navy-900">Super Admin</td>
              <td className="px-4 py-2 text-navy-700">
                <span className="flex items-center gap-1 text-green-700">
                  <CheckCircle2 size={14} /> Full
                </span>
              </td>
              <td className="px-4 py-2 text-navy-700">Yes</td>
            </tr>
            <tr className="border-t border-navy-100">
              <td className="px-4 py-2 font-medium text-navy-900">Sub Admin</td>
              <td className="px-4 py-2 text-navy-700">
                <span className="flex items-center gap-1 text-green-700">
                  <CheckCircle2 size={14} /> Full (identical to Super Admin)
                </span>
              </td>
              <td className="px-4 py-2 text-navy-700">Yes</td>
            </tr>
          </tbody>
          </table>
        </div>
      </div>

      <p className="mt-6 text-xs text-navy-500">
        Restricting a sub admin to specific sections (e.g. only Support, or read-only access) would
        require a real per-page permission system — a separate, larger piece of work that touches
        the authorization check on every admin page.
      </p>
    </div>
  );
}
