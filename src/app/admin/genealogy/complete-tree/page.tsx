import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function CompleteNetworkTreePage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/genealogy/complete-tree");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const roots = await prisma.treePlacement.findMany({
    where: { parentId: null },
    include: {
      user: { select: { memberId: true, name: true, status: true } },
      _count: { select: { children: true } },
    },
    orderBy: { createdAt: "asc" },
  });

  const descendantCounts = await Promise.all(
    roots.map((r) => prisma.treePlacement.count({ where: { path: { startsWith: `${r.path}.` } } })),
  );

  return (
    <div className="w-full px-4 py-12 sm:px-6 lg:px-10">
      <Link href="/admin/genealogy" className="flex items-center gap-1.5 text-sm font-medium text-navy-600 hover:text-navy-900">
        <ArrowLeft size={14} />
        Network / Genealogy Management
      </Link>

      <h1 className="mt-3 text-2xl font-semibold text-navy-900">Complete Network Tree</h1>
      <p className="mt-1 text-sm text-navy-600">
        Every root (Direct Entry) in the network. Each root is its own independent tree — open one to view its full downline.
      </p>

      <div className="mt-6 overflow-hidden rounded-xl border border-navy-100">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
          <thead className="bg-navy-50 text-left text-navy-500">
            <tr>
              <th className="px-4 py-2 font-medium">Root member</th>
              <th className="px-4 py-2 font-medium">Status</th>
              <th className="px-4 py-2 font-medium">Direct slots filled</th>
              <th className="px-4 py-2 font-medium">Total network under root</th>
              <th className="px-4 py-2" />
            </tr>
          </thead>
          <tbody>
            {roots.map((r, i) => (
              <tr key={r.id} className="border-t border-navy-100">
                <td className="px-4 py-2 text-navy-900">
                  {r.user.memberId} <span className="text-navy-400">· {r.user.name}</span>
                </td>
                <td className="px-4 py-2 text-navy-700">{r.user.status}</td>
                <td className="px-4 py-2 text-navy-700">{r._count.children}/3</td>
                <td className="px-4 py-2 text-navy-700">{descendantCounts[i]}</td>
                <td className="px-4 py-2 text-right">
                  <Link
                    href={`/admin/tree?root=${r.user.memberId}`}
                    className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-800"
                  >
                    View tree
                    <ArrowRight size={12} />
                  </Link>
                </td>
              </tr>
            ))}
            {roots.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-navy-500">
                  No network roots placed yet.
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
