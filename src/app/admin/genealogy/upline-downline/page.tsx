import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { ArrowLeft } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { getUplineDownlineView } from "@/lib/tree/upline-downline";
import { Button } from "@/components/ui/button";

export default async function UplineDownlinePage({
  searchParams,
}: {
  searchParams: Promise<{ member?: string }>;
}) {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/genealogy/upline-downline");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const { member } = await searchParams;
  const view = member ? await getUplineDownlineView(member) : null;

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <Link href="/admin/genealogy" className="flex items-center gap-1.5 text-sm font-medium text-navy-600 hover:text-navy-900">
        <ArrowLeft size={14} />
        Network / Genealogy Management
      </Link>

      <h1 className="mt-3 text-2xl font-semibold text-navy-900">Upline / Downline Details</h1>
      <p className="mt-1 text-sm text-navy-600">A member&apos;s full structural placement chain upward, and direct downline below.</p>

      <form className="mt-4 flex gap-2" action="/admin/genealogy/upline-downline">
        <input
          name="member"
          defaultValue={member}
          placeholder="DPH123456"
          className="rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />
        <Button type="submit">View</Button>
      </form>

      {member && !view && <p className="mt-6 text-navy-600">No tree placement found for that Member ID.</p>}

      {view && (
        <div className="mt-6 space-y-6">
          <div className="rounded-xl border border-navy-100 bg-white p-5 shadow-sm">
            <p className="text-xs font-medium uppercase tracking-wide text-navy-500">Member</p>
            <p className="mt-1 text-sm text-navy-900">
              {view.user.name} <span className="font-mono text-navy-500">({view.user.memberId})</span> · Level {view.user.level} · {view.user.status}
            </p>
            <p className="mt-1 text-sm text-navy-600">Total downline (all levels): {view.totalDownlineCount}</p>
          </div>

          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wide text-navy-500">
              Upline ({view.upline.length}) — closest sponsor first
            </h2>
            {view.upline.length === 0 ? (
              <p className="mt-2 text-sm text-navy-500">This member is a network root — no upline.</p>
            ) : (
              <ol className="mt-2 space-y-1.5">
                {view.upline.map((u, i) => (
                  <li key={u.memberId} className="flex items-center gap-2 rounded-lg border border-navy-100 bg-white px-3 py-2 text-sm">
                    <span className="text-xs text-navy-400">#{i + 1}</span>
                    <span className="text-navy-900">{u.name}</span>
                    <span className="font-mono text-xs text-navy-500">{u.memberId}</span>
                    <span className="text-xs text-navy-400">Level {u.level}</span>
                  </li>
                ))}
              </ol>
            )}
          </div>

          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wide text-navy-500">
              Direct downline ({view.directDownline.length}/3)
            </h2>
            {view.directDownline.length === 0 ? (
              <p className="mt-2 text-sm text-navy-500">No one placed directly under this member yet.</p>
            ) : (
              <div className="mt-2 overflow-hidden rounded-xl border border-navy-100">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                  <thead className="bg-navy-50 text-left text-navy-500">
                    <tr>
                      <th className="px-4 py-2 font-medium">Member</th>
                      <th className="px-4 py-2 font-medium">Slot</th>
                      <th className="px-4 py-2 font-medium">Status</th>
                      <th className="px-4 py-2 font-medium">Their direct slots</th>
                      <th className="px-4 py-2" />
                    </tr>
                  </thead>
                  <tbody>
                    {view.directDownline.map((d) => (
                      <tr key={d.memberId} className="border-t border-navy-100">
                        <td className="px-4 py-2 text-navy-900">
                          {d.name} <span className="font-mono text-xs text-navy-400">{d.memberId}</span>
                        </td>
                        <td className="px-4 py-2 text-navy-700">{d.position}</td>
                        <td className="px-4 py-2 text-navy-700">{d.status}</td>
                        <td className="px-4 py-2 text-navy-700">{d.childCount}/3</td>
                        <td className="px-4 py-2 text-right">
                          <Link
                            href={`/admin/genealogy/upline-downline?member=${d.memberId}`}
                            className="text-xs font-medium text-indigo-600 hover:text-indigo-800"
                          >
                            View their details
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
