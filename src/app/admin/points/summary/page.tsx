import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getMemberPointsSummaryList } from "@/lib/points/member-points-summary";

export default async function AdminPointsSummaryPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/points/summary");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const rows = await getMemberPointsSummaryList();

  return (
    <div className="w-full px-4 py-12 sm:px-6 lg:px-10">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-navy-900">Point details (member-wise)</h1>
        <Link href="/admin/points" className="text-sm font-medium text-navy-700 underline">
          Full ledger
        </Link>
      </div>
      <p className="mt-1 text-sm text-navy-600">
        Approved Silver, Golden, and Bonus Point totals per member, highest total first.
      </p>

      <div className="mt-6 overflow-hidden rounded-xl border border-navy-100">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
          <thead className="bg-navy-50 text-left text-navy-500">
            <tr>
              <th className="px-4 py-2 font-medium">Member</th>
              <th className="px-4 py-2 font-medium">Silver Points</th>
              <th className="px-4 py-2 font-medium">Golden Points</th>
              <th className="px-4 py-2 font-medium">Bonus Points</th>
              <th className="px-4 py-2 font-medium">Total</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.userId} className="border-t border-navy-100">
                <td className="px-4 py-2 text-navy-900">
                  {row.memberId} <span className="text-navy-400">· {row.name}</span>
                </td>
                <td className="px-4 py-2 text-navy-700">{row.silverPoints.toLocaleString("en-IN")}</td>
                <td className="px-4 py-2 text-navy-700">{row.goldenPoints.toLocaleString("en-IN")}</td>
                <td className="px-4 py-2 text-navy-700">{row.bonusPoints.toLocaleString("en-IN")}</td>
                <td className="px-4 py-2 font-semibold text-navy-900">{row.total.toLocaleString("en-IN")}</td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-navy-500">
                  No points earned yet.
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
