import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { ArrowRight, Crown } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { getAdminAlertsCached, getSeenDirectorIds } from "@/lib/admin-alerts";
import { getDirectorLevelList, DIRECTOR_THRESHOLD_POINTS } from "@/lib/directors";
import { ALERT_DOT } from "@/lib/admin-alert-styles";
import { MarkDirectorsSeenButton } from "@/components/admin/mark-directors-seen-button";

export const dynamic = "force-dynamic";

export default async function AdminNotificationsPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/notifications");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  // Always fresh on this page.
  const [alerts, directors, seenIds] = await Promise.all([getAdminAlertsCached(true), getDirectorLevelList(), getSeenDirectorIds()]);
  const seen = new Set(seenIds);
  const waiting = alerts.filter((a) => a.count > 0);
  const clear = alerts.filter((a) => a.count === 0);
  const newDirectorCount = directors.filter((d) => !seen.has(d.userId)).length;

  return (
    <div className="w-full px-4 py-12 sm:px-6 lg:px-10">
      <h1 className="text-2xl font-semibold text-navy-900">Notifications</h1>
      <p className="mt-1 text-sm text-navy-600">
        Everything waiting for you, worked out live from the data — counts go down by themselves once each item is handled.
      </p>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        {waiting.map((a) => (
          <section key={a.key} className="rounded-xl border border-navy-100 bg-white p-5 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${ALERT_DOT[a.tone]}`} />
                <div>
                  <h2 className="text-sm font-semibold text-navy-900">{a.title}</h2>
                  <p className="mt-0.5 text-xs text-navy-600">{a.message}</p>
                </div>
              </div>
              <span className="rounded-full bg-navy-900 px-2.5 py-0.5 text-xs font-bold text-white">{a.count}</span>
            </div>

            {a.items.length > 0 && (
              <ul className="mt-3 divide-y divide-navy-50 rounded-lg border border-navy-100">
                {a.items.map((item, i) => {
                  const body = (
                    <>
                      <span className="truncate text-sm text-navy-900">{item.label}</span>
                      {item.detail && <span className="shrink-0 text-xs text-navy-500">{item.detail}</span>}
                    </>
                  );
                  return (
                    <li key={i}>
                      {item.href ? (
                        <Link href={item.href} className="flex items-center justify-between gap-3 px-3 py-2 hover:bg-navy-50">
                          {body}
                        </Link>
                      ) : (
                        <div className="flex items-center justify-between gap-3 px-3 py-2">{body}</div>
                      )}
                    </li>
                  );
                })}
                {a.count > a.items.length && <li className="px-3 py-2 text-xs text-navy-500">…and {a.count - a.items.length} more</li>}
              </ul>
            )}

            <div className="mt-3 flex items-center gap-2">
              <Link
                href={a.href}
                className="inline-flex items-center gap-1 rounded-lg bg-navy-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-navy-800"
              >
                Open <ArrowRight size={12} />
              </Link>
              {a.canMarkSeen && <MarkDirectorsSeenButton />}
            </div>
          </section>
        ))}
      </div>

      {waiting.length === 0 && (
        <p className="mt-6 rounded-xl border border-green-200 bg-green-50 px-4 py-6 text-center text-sm font-medium text-green-800">
          All caught up — nothing is waiting for you.
        </p>
      )}

      {clear.length > 0 && (
        <div className="mt-6">
          <p className="text-xs font-semibold uppercase tracking-wide text-navy-400">Nothing waiting</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {clear.map((a) => (
              <Link key={a.key} href={a.href} className="rounded-full border border-navy-100 bg-white px-3 py-1 text-xs text-navy-500 hover:text-navy-800">
                {a.title} ✓
              </Link>
            ))}
          </div>
        </div>
      )}

      <section id="directors" className="mt-10 scroll-mt-24">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-navy-900">
            <Crown size={18} className="text-amber-500" /> Director Level List
          </h2>
          {newDirectorCount > 0 && <MarkDirectorsSeenButton />}
        </div>
        <p className="mt-1 text-sm text-navy-600">
          Members who reached {DIRECTOR_THRESHOLD_POINTS.toLocaleString("en-IN")} approved Bonus Points, highest first. New achievers are
          marked until you mark them as seen.
        </p>
        <div className="mt-3 overflow-hidden rounded-xl border border-navy-100 bg-white">
          <table className="w-full text-sm">
            <thead className="bg-navy-50 text-left text-navy-500">
              <tr>
                <th className="px-4 py-2 font-medium">#</th>
                <th className="px-4 py-2 font-medium">Member</th>
                <th className="px-4 py-2 text-right font-medium">Bonus Points</th>
                <th className="px-4 py-2" />
              </tr>
            </thead>
            <tbody>
              {directors.map((d, i) => (
                <tr key={d.userId} className="border-t border-navy-100">
                  <td className="px-4 py-2 text-navy-500">{i + 1}</td>
                  <td className="px-4 py-2">
                    <Link href={`/admin/members/${d.userId}`} className="font-medium text-navy-900 hover:underline">
                      {d.name}
                    </Link>
                    <span className="ml-2 text-xs text-navy-500">{d.memberId}</span>
                  </td>
                  <td className="px-4 py-2 text-right tabular-nums text-navy-900">{d.totalBonusPoints.toLocaleString("en-IN")}</td>
                  <td className="px-4 py-2 text-right">
                    {!seen.has(d.userId) && <span className="rounded-full bg-green-100 px-2 py-0.5 text-[10px] font-bold text-green-700">NEW</span>}
                  </td>
                </tr>
              ))}
              {directors.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-4 py-6 text-center text-navy-500">
                    No member has reached Director level yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
