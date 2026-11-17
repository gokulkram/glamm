import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getNodeWithChildren } from "@/lib/tree/view";
import { TreeExplorer } from "@/components/tree/tree-explorer";
import { Button } from "@/components/ui/button";

export default async function AdminTreePage({
  searchParams,
}: {
  searchParams: Promise<{ root?: string }>;
}) {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/tree");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const { root } = await searchParams;

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <h1 className="text-2xl font-semibold text-navy-900">Referral tree (admin)</h1>
      <p className="mt-1 text-sm text-navy-600">
        Enter any Member ID to view that member&apos;s downline, up to 10 levels.
      </p>

      <form className="mt-4 flex gap-2" action="/admin/tree">
        <input
          name="root"
          defaultValue={root}
          placeholder="DPH123456"
          className="rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />
        <Button type="submit">View tree</Button>
      </form>

      {root && <AdminTreeSection memberId={root} viewerUserId={session.user.id} />}
    </div>
  );
}

async function AdminTreeSection({
  memberId,
  viewerUserId,
}: {
  memberId: string;
  viewerUserId: string;
}) {
  const user = await prisma.user.findUnique({
    where: { memberId: memberId.trim().toUpperCase() },
    include: { treePlacement: true },
  });

  if (!user || !user.treePlacement) {
    return <p className="mt-6 text-navy-600">No tree placement found for that Member ID.</p>;
  }

  const result = await getNodeWithChildren(user.treePlacement.id, viewerUserId);
  if (!result) return <p className="mt-6 text-navy-600">Tree data not found.</p>;

  return (
    <div className="mt-6 rounded-xl border border-navy-100 bg-white p-6 shadow-sm">
      <TreeExplorer root={result.node} initialChildren={result.children} />
    </div>
  );
}
