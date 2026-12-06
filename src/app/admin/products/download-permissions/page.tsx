import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { ArrowLeft } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { getDownloadPermissions } from "@/lib/admin/product-management";
import { MaxDownloadsEditor } from "@/components/admin/max-downloads-editor";

export default async function DownloadPermissionsPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/products/download-permissions");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const entitlements = await getDownloadPermissions();

  return (
    <div className="w-full px-4 py-12 sm:px-6 lg:px-10">
      <Link href="/admin/products" className="flex items-center gap-1.5 text-sm font-medium text-navy-600 hover:text-navy-900">
        <ArrowLeft size={14} />
        Digital Product Management
      </Link>

      <h1 className="mt-3 text-2xl font-semibold text-navy-900">Download Permission</h1>
      <p className="mt-1 text-sm text-navy-600">
        How many times each buyer may download their product. Change the number and save.
      </p>

      <div className="mt-6 overflow-hidden rounded-xl border border-navy-100">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
          <thead className="bg-navy-50 text-left text-navy-500">
            <tr>
              <th className="px-4 py-2 font-medium">Member</th>
              <th className="px-4 py-2 font-medium">Product</th>
              <th className="px-4 py-2 font-medium">Downloads used</th>
              <th className="px-4 py-2 font-medium">Max downloads</th>
            </tr>
          </thead>
          <tbody>
            {entitlements.map((e) => (
              <tr key={e.id} className="border-t border-navy-100">
                <td className="px-4 py-2 text-navy-900">
                  {e.user.memberId} <span className="text-navy-400">· {e.user.name}</span>
                </td>
                <td className="px-4 py-2 text-navy-700">{e.product.name}</td>
                <td className="px-4 py-2 text-navy-700">{e.downloadsUsed}</td>
                <td className="px-4 py-2">
                  <MaxDownloadsEditor entitlementId={e.id} maxDownloads={e.maxDownloads} />
                </td>
              </tr>
            ))}
            {entitlements.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-6 text-center text-navy-500">
                  No download entitlements yet.
                </td>
              </tr>
            )}
          </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
