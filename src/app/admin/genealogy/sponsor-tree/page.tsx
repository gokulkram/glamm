import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { ArrowLeft } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { getSponsorTreeView } from "@/lib/tree/sponsor";
import { Button } from "@/components/ui/button";

export default async function SponsorTreePage({
  searchParams,
}: {
  searchParams: Promise<{ member?: string }>;
}) {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/genealogy/sponsor-tree");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const { member } = await searchParams;
  const view = member ? await getSponsorTreeView(member) : null;

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <Link href="/admin/genealogy" className="flex items-center gap-1.5 text-sm font-medium text-navy-600 hover:text-navy-900">
        <ArrowLeft size={14} />
        Network / Genealogy Management
      </Link>

      <h1 className="mt-3 text-2xl font-semibold text-navy-900">Sponsor Tree</h1>
      <p className="mt-1 text-sm text-navy-600">
        Who introduced whom — attribution, not structural placement. (A sponsor&apos;s referral can land
        elsewhere in their downline once their own 3 slots are full.)
      </p>

      <form className="mt-4 flex gap-2" action="/admin/genealogy/sponsor-tree">
        <input
          name="member"
          defaultValue={member}
          placeholder="DPH123456"
          className="rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />
        <Button type="submit">View sponsor tree</Button>
      </form>

      {member && !view && <p className="mt-6 text-navy-600">No member found for that Member ID.</p>}

      {view && (
        <div className="mt-6 space-y-6">
          <div className="rounded-xl border border-navy-100 bg-white p-5 shadow-sm">
            <p className="text-xs font-medium uppercase tracking-wide text-navy-500">Sponsor</p>
            {view.sponsor ? (
              <p className="mt-1 text-sm text-navy-900">
                {view.sponsor.name} <span className="font-mono text-navy-500">({view.sponsor.memberId})</span>
              </p>
            ) : (
              <p className="mt-1 text-sm text-navy-500">No sponsor — this member joined via Direct Entry.</p>
            )}
          </div>

          <div className="rounded-xl border border-navy-100 bg-white p-5 shadow-sm">
            <p className="text-xs font-medium uppercase tracking-wide text-navy-500">
              {view.user.name} ({view.user.memberId})
            </p>
            <p className="mt-1 text-sm text-navy-600">Directly sponsored {view.sponsees.length} member(s)</p>
          </div>

          <div className="overflow-hidden rounded-xl border border-navy-100">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
              <thead className="bg-navy-50 text-left text-navy-500">
                <tr>
                  <th className="px-4 py-2 font-medium">Sponsored member</th>
                  <th className="px-4 py-2 font-medium">Status</th>
                  <th className="px-4 py-2 font-medium">Joined</th>
                  <th className="px-4 py-2 font-medium">Placement</th>
                  <th className="px-4 py-2" />
                </tr>
              </thead>
              <tbody>
                {view.sponsees.map((s) => (
                  <tr key={s.memberId} className="border-t border-navy-100">
                    <td className="px-4 py-2 text-navy-900">
                      {s.name} <span className="font-mono text-xs text-navy-400">{s.memberId}</span>
                    </td>
                    <td className="px-4 py-2 text-navy-700">{s.status}</td>
                    <td className="px-4 py-2 text-navy-700">{s.joinedAt.toLocaleDateString("en-IN")}</td>
                    <td className="px-4 py-2">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                          s.placedDirectlyUnderSponsor ? "bg-green-100 text-green-700" : "bg-amber-100 text-amber-700"
                        }`}
                      >
                        {s.placedDirectlyUnderSponsor ? "Direct slot" : "Spillover"}
                      </span>
                    </td>
                    <td className="px-4 py-2 text-right">
                      <Link
                        href={`/admin/genealogy/sponsor-tree?member=${s.memberId}`}
                        className="text-xs font-medium text-indigo-600 hover:text-indigo-800"
                      >
                        View their sponsor tree
                      </Link>
                    </td>
                  </tr>
                ))}
                {view.sponsees.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-4 py-6 text-center text-navy-500">
                      No one sponsored yet.
                    </td>
                  </tr>
                )}
              </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
