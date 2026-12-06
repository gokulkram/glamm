import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { ArrowLeft } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { getDownloadHistory } from "@/lib/admin/product-management";

export default async function DownloadHistoryPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/products/download-history");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const downloads = await getDownloadHistory();

  return (
    <div className="w-full px-4 py-12 sm:px-6 lg:px-10">
      <Link href="/admin/products" className="flex items-center gap-1.5 text-sm font-medium text-navy-600 hover:text-navy-900">
        <ArrowLeft size={14} />
        Digital Product Management
      </Link>

      <h1 className="mt-3 text-2xl font-semibold text-navy-900">Download History</h1>
      <p className="mt-1 text-sm text-navy-600">Every individual file download, newest first.</p>

      <div className="mt-6 overflow-hidden rounded-xl border border-navy-100">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
          <thead className="bg-navy-50 text-left text-navy-500">
            <tr>
              <th className="px-4 py-2 font-medium">Member</th>
              <th className="px-4 py-2 font-medium">Product</th>
              <th className="px-4 py-2 font-medium">Date &amp; time</th>
              <th className="px-4 py-2 font-medium">IP address</th>
            </tr>
          </thead>
          <tbody>
            {downloads.map((d) => (
              <tr key={d.id} className="border-t border-navy-100">
                <td className="px-4 py-2 text-navy-900">
                  {d.user.memberId} <span className="text-navy-400">· {d.user.name}</span>
                </td>
                <td className="px-4 py-2 text-navy-700">{d.entitlement.product.name}</td>
                <td className="px-4 py-2 text-navy-700">{d.createdAt.toLocaleString("en-IN")}</td>
                <td className="px-4 py-2 font-mono text-xs text-navy-700">{d.ipAddress ?? "—"}</td>
              </tr>
            ))}
            {downloads.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-6 text-center text-navy-500">
                  No downloads recorded yet.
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
