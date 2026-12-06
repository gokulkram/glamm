import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { ArrowLeft } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { searchNetwork } from "@/lib/tree/network-search";
import { Button } from "@/components/ui/button";

export default async function NetworkSearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/genealogy/search");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const { q } = await searchParams;
  const results = q ? await searchNetwork(q) : [];

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <Link href="/admin/genealogy" className="flex items-center gap-1.5 text-sm font-medium text-navy-600 hover:text-navy-900">
        <ArrowLeft size={14} />
        Network / Genealogy Management
      </Link>

      <h1 className="mt-3 text-2xl font-semibold text-navy-900">Network Search</h1>
      <p className="mt-1 text-sm text-navy-600">Find any member by Member ID, name, or mobile number.</p>

      <form className="mt-4 flex gap-2" action="/admin/genealogy/search">
        <input
          name="q"
          defaultValue={q}
          placeholder="Member ID, name, or mobile"
          className="w-72 rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />
        <Button type="submit">Search</Button>
      </form>

      {q && (
        <div className="mt-6 overflow-hidden rounded-xl border border-navy-100">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
            <thead className="bg-navy-50 text-left text-navy-500">
              <tr>
                <th className="px-4 py-2 font-medium">Member</th>
                <th className="px-4 py-2 font-medium">Mobile</th>
                <th className="px-4 py-2 font-medium">Status</th>
                <th className="px-4 py-2 font-medium">Level</th>
                <th className="px-4 py-2" />
              </tr>
            </thead>
            <tbody>
              {results.map((r) => (
                <tr key={r.userId} className="border-t border-navy-100">
                  <td className="px-4 py-2 text-navy-900">
                    {r.name} <span className="font-mono text-xs text-navy-400">{r.memberId}</span>
                  </td>
                  <td className="px-4 py-2 font-mono text-xs text-navy-700">{r.mobile}</td>
                  <td className="px-4 py-2 text-navy-700">{r.status}</td>
                  <td className="px-4 py-2 text-navy-700">{r.level ?? "—"}</td>
                  <td className="px-4 py-2 text-right">
                    <div className="flex justify-end gap-3">
                      <Link href={`/admin/tree?root=${r.memberId}`} className="text-xs font-medium text-indigo-600 hover:text-indigo-800">
                        View tree
                      </Link>
                      <Link href={`/admin/members/${r.userId}`} className="text-xs font-medium text-navy-500 hover:text-navy-700">
                        Profile
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
              {results.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-navy-500">
                    No matches found.
                  </td>
                </tr>
              )}
            </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
