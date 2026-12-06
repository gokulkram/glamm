import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { ArrowLeft } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { getListA, getListB, isAutoMatchDirectEntry, isInOwnTree } from "@/lib/tree/matching";
import { AUTO_MATCH_DIRECT_ENTRY_KEY } from "@/lib/settings-keys";
import { SettingToggle } from "@/components/admin/setting-toggle";
import { MatchMemberForm } from "@/components/admin/match-member-form";

export const dynamic = "force-dynamic";

export default async function MatchingMemberPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/members/matching");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const [listA, listB, autoMatch] = await Promise.all([getListA(), getListB(), isAutoMatchDirectEntry()]);
  const date = (d: Date) => new Date(d).toLocaleDateString("en-IN");
  // List B falls back to "1 completed, 2 pending" when nobody has 2 slots filled.
  const listBFilled = listB[0]?.filled ?? 2;
  const listBTitle = listBFilled === 1 ? "1 completed, 2 pending" : "2 completed, 1 pending";

  return (
    <div className="w-full px-4 py-12 sm:px-6 lg:px-10">
      <Link href="/admin/members" className="flex items-center gap-1.5 text-sm font-medium text-navy-600 hover:text-navy-900">
        <ArrowLeft size={14} />
        Member Management
      </Link>

      <h1 className="mt-3 text-2xl font-semibold text-navy-900">Matching Member</h1>
      <p className="mt-1 max-w-3xl text-sm text-navy-600">
        Place a Direct Entry member (List A) into the vacant slot of a member who has filled 2 of their 3 slots
        (List B). When no member has 2 slots filled, List B shows members with 1 of 3 slots filled instead. The List A
        member moves with their own downline into the List B member&apos;s first vacant slot.
      </p>

      <SettingToggle
        settingKey={AUTO_MATCH_DIRECT_ENTRY_KEY}
        enabled={autoMatch}
        label="Auto match new Direct Entry members"
        onText="On (automatic) — each new Direct Entry registration is placed straight into the first List B vacant slot (oldest member first). If List B is empty, they wait in List A."
        offText="Off (manual) — new Direct Entry members wait in List A until you match them below."
      />

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <section className="overflow-hidden rounded-xl border border-navy-100 bg-white shadow-sm">
          <header className="border-b border-navy-100 bg-navy-50 px-4 py-3">
            <h2 className="text-sm font-semibold text-navy-900">
              List A — Direct Entry members <span className="font-normal text-navy-500">({listA.length})</span>
            </h2>
            <p className="text-xs text-navy-500">Registered without a referral and not yet placed under anyone.</p>
          </header>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-navy-500">
                <tr>
                  <th className="px-4 py-2 font-medium">Member</th>
                  <th className="px-4 py-2 font-medium">Joined</th>
                  <th className="px-4 py-2 font-medium">Own downline</th>
                  <th className="px-4 py-2 text-right font-medium">Match into List B</th>
                </tr>
              </thead>
              <tbody>
                {listA.map((a) => (
                  <tr key={a.userId} className="border-t border-navy-100">
                    <td className="px-4 py-2">
                      <p className="text-navy-900">{a.name}</p>
                      <p className="text-xs text-navy-500">
                        {a.memberId} · {a.status}
                      </p>
                    </td>
                    <td className="px-4 py-2 text-navy-700">{date(a.joinedAt)}</td>
                    <td className="px-4 py-2 text-navy-700">{a.downline}</td>
                    <td className="px-4 py-2 text-right">
                      <MatchMemberForm
                        listAUserId={a.userId}
                        listAName={`${a.name} (${a.memberId})`}
                        options={listB
                          .filter((b) => !isInOwnTree(a.path, b.path))
                          .map((b) => ({ userId: b.userId, label: `${b.name} (${b.memberId}) — slot ${b.vacantPosition}` }))}
                      />
                    </td>
                  </tr>
                ))}
                {listA.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-4 py-6 text-center text-navy-500">
                      No Direct Entry members waiting.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="overflow-hidden rounded-xl border border-navy-100 bg-white shadow-sm">
          <header className="border-b border-navy-100 bg-navy-50 px-4 py-3">
            <h2 className="text-sm font-semibold text-navy-900">
              List B — {listBTitle} <span className="font-normal text-navy-500">({listB.length})</span>
            </h2>
            <p className="text-xs text-navy-500">
              {listBFilled === 1
                ? "No member has 2 of 3 slots filled, so these are active members with 1 of 3 slots filled."
                : "Active members with 2 of 3 slots filled."}{" "}
              Auto match uses this order (oldest first).
            </p>
          </header>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-navy-500">
                <tr>
                  <th className="px-4 py-2 font-medium">#</th>
                  <th className="px-4 py-2 font-medium">Member</th>
                  <th className="px-4 py-2 font-medium">Joined</th>
                  <th className="px-4 py-2 font-medium">Slots</th>
                </tr>
              </thead>
              <tbody>
                {listB.map((b, i) => (
                  <tr key={b.userId} className="border-t border-navy-100">
                    <td className="px-4 py-2 text-navy-500">{i + 1}</td>
                    <td className="px-4 py-2">
                      <p className="text-navy-900">{b.name}</p>
                      <p className="text-xs text-navy-500">{b.memberId}</p>
                    </td>
                    <td className="px-4 py-2 text-navy-700">{date(b.joinedAt)}</td>
                    <td className="px-4 py-2">
                      <span className="rounded-full bg-gold-50 px-2 py-0.5 text-xs font-medium text-navy-700">
                        {b.filled} / 3 · slot {b.vacantPosition} vacant
                      </span>
                    </td>
                  </tr>
                ))}
                {listB.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-4 py-6 text-center text-navy-500">
                      No members with 2 or 1 of 3 slots filled.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
