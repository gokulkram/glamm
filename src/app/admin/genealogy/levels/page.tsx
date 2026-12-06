import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { ArrowLeft } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const LEVELS = [1, 2, 3, 4, 5, 6, 7, 8, 9];

export default async function LevelWiseMembersPage({
  searchParams,
}: {
  searchParams: Promise<{ level?: string }>;
}) {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/genealogy/levels");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const { level: levelParam } = await searchParams;
  const parsed = Number(levelParam);
  const level = LEVELS.includes(parsed) ? parsed : 1;

  const members = await prisma.treePlacement.findMany({
    where: { level },
    include: {
      user: { select: { memberId: true, name: true, status: true, mobile: true } },
      parent: { include: { user: { select: { memberId: true } } } },
    },
    orderBy: { createdAt: "asc" },
  });

  return (
    <div className="w-full px-4 py-12 sm:px-6 lg:px-10">
      <Link href="/admin/genealogy" className="flex items-center gap-1.5 text-sm font-medium text-navy-600 hover:text-navy-900">
        <ArrowLeft size={14} />
        Network / Genealogy Management
      </Link>

      <h1 className="mt-3 text-2xl font-semibold text-navy-900">Level-wise Members</h1>
      <p className="mt-1 text-sm text-navy-600">Every member currently placed at a given level, 1 through 9.</p>

      <div className="mt-4 flex flex-wrap gap-2">
        {LEVELS.map((l) => (
          <Link
            key={l}
            href={`/admin/genealogy/levels?level=${l}`}
            className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
              l === level ? "bg-indigo-600 text-white" : "bg-navy-100 text-navy-700 hover:bg-navy-200"
            }`}
          >
            Level {l}
          </Link>
        ))}
      </div>

      <div className="mt-6 overflow-hidden rounded-xl border border-navy-100">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
          <thead className="bg-navy-50 text-left text-navy-500">
            <tr>
              <th className="px-4 py-2 font-medium">Member</th>
              <th className="px-4 py-2 font-medium">Mobile</th>
              <th className="px-4 py-2 font-medium">Status</th>
              <th className="px-4 py-2 font-medium">Placed under</th>
            </tr>
          </thead>
          <tbody>
            {members.map((m) => (
              <tr key={m.id} className="border-t border-navy-100">
                <td className="px-4 py-2 text-navy-900">
                  {m.user.memberId} <span className="text-navy-400">· {m.user.name}</span>
                </td>
                <td className="px-4 py-2 font-mono text-xs text-navy-700">{m.user.mobile}</td>
                <td className="px-4 py-2 text-navy-700">{m.user.status}</td>
                <td className="px-4 py-2 font-mono text-xs text-navy-700">{m.parent?.user.memberId ?? "—"}</td>
              </tr>
            ))}
            {members.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-6 text-center text-navy-500">
                  No members placed at Level {level} yet.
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
