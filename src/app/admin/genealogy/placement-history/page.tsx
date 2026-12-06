import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { ArrowLeft } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function PlacementHistoryPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/genealogy/placement-history");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const placements = await prisma.treePlacement.findMany({
    include: {
      user: { select: { memberId: true, name: true } },
      parent: { include: { user: { select: { memberId: true, name: true } } } },
    },
    orderBy: { createdAt: "desc" },
    take: 500,
  });

  return (
    <div className="w-full px-4 py-12 sm:px-6 lg:px-10">
      <Link href="/admin/genealogy" className="flex items-center gap-1.5 text-sm font-medium text-navy-600 hover:text-navy-900">
        <ArrowLeft size={14} />
        Network / Genealogy Management
      </Link>

      <h1 className="mt-3 text-2xl font-semibold text-navy-900">Member Placement History</h1>
      <p className="mt-1 text-sm text-navy-600">
        Each member&apos;s tree position is set once, at registration, and never changes afterward — this is a
        chronological record of every placement event, newest first.
      </p>

      <div className="mt-6 overflow-hidden rounded-xl border border-navy-100">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
          <thead className="bg-navy-50 text-left text-navy-500">
            <tr>
              <th className="px-4 py-2 font-medium">Member placed</th>
              <th className="px-4 py-2 font-medium">Placed under</th>
              <th className="px-4 py-2 font-medium">Level</th>
              <th className="px-4 py-2 font-medium">Slot</th>
              <th className="px-4 py-2 font-medium">Date &amp; time</th>
            </tr>
          </thead>
          <tbody>
            {placements.map((p) => (
              <tr key={p.id} className="border-t border-navy-100">
                <td className="px-4 py-2 text-navy-900">
                  {p.user.memberId} <span className="text-navy-400">· {p.user.name}</span>
                </td>
                <td className="px-4 py-2 font-mono text-xs text-navy-700">
                  {p.parent ? `${p.parent.user.memberId} · ${p.parent.user.name}` : "— (network root)"}
                </td>
                <td className="px-4 py-2 text-navy-700">{p.level}</td>
                <td className="px-4 py-2 text-navy-700">{p.position}</td>
                <td className="px-4 py-2 text-navy-700">{p.createdAt.toLocaleString("en-IN")}</td>
              </tr>
            ))}
            {placements.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-navy-500">
                  No placements recorded yet.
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
