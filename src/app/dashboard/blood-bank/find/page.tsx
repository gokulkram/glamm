import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { Phone } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getChatContacts } from "@/lib/chat";
import { findDonors, BLOOD_GROUPS } from "@/lib/blood-bank";
import { MemberPageShell } from "@/components/dashboard/member-page-shell";
import { BloodBankSubNav } from "@/components/blood-bank/blood-bank-sub-nav";

const DEFAULT_AVATAR = "/avatars/default-avatar.svg";

export default async function FindDonorsPage({
  searchParams,
}: {
  searchParams: Promise<{ bloodGroup?: string; location?: string }>;
}) {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/dashboard/blood-bank/find");
  if (session.user.role === "SUPER_ADMIN") redirect("/admin");

  const { user } = session;
  const isMember = user.role === "MEMBER";
  const { bloodGroup, location } = await searchParams;
  const hasSearched = !!bloodGroup;

  const [treePlacement, teamContacts, results] = await Promise.all([
    isMember ? prisma.treePlacement.findUnique({ where: { userId: user.id } }) : null,
    isMember ? getChatContacts(user.id) : [],
    isMember && bloodGroup ? findDonors(bloodGroup, location ?? "") : Promise.resolve([]),
  ]);

  return (
    <MemberPageShell
      name={user.name}
      memberId={user.memberId}
      isMember={isMember}
      level={treePlacement?.level ?? null}
      teamContacts={teamContacts}
    >
      <h1 className="text-2xl font-semibold text-navy-900">Blood Bank</h1>
      <p className="mt-1 text-sm text-navy-600">Find donors by blood group and location.</p>

      <div className="mt-6">
        <BloodBankSubNav />
      </div>

      <form method="get" className="mt-6 flex flex-wrap items-end gap-3">
        <div>
          <label htmlFor="bloodGroup" className="block text-sm font-medium text-navy-800">
            Blood group needed
          </label>
          <select
            id="bloodGroup"
            name="bloodGroup"
            required
            defaultValue={bloodGroup ?? ""}
            className="mt-1 w-40 rounded-lg border border-navy-200 bg-white px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          >
            <option value="" disabled>
              Select...
            </option>
            {BLOOD_GROUPS.map((bg) => (
              <option key={bg} value={bg}>
                {bg}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="location" className="block text-sm font-medium text-navy-800">
            Location
          </label>
          <input
            id="location"
            name="location"
            placeholder="City / area"
            defaultValue={location ?? ""}
            className="mt-1 w-48 rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>
        <button
          type="submit"
          className="rounded-lg bg-navy-900 px-4 py-2 text-sm font-medium text-white hover:bg-navy-800"
        >
          Search
        </button>
      </form>

      {hasSearched && (
        <div className="mt-6">
          {results.length === 0 ? (
            <p className="text-sm text-navy-500">No available donors found for {bloodGroup} yet.</p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {results.map((d) => (
                <div key={d.userId} className="flex items-center gap-3 rounded-xl border border-navy-100 bg-white p-4 shadow-sm">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={d.photoUrl ?? DEFAULT_AVATAR} alt="" className="h-12 w-12 rounded-full object-cover ring-2 ring-gray-300" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-navy-900">{d.name}</p>
                    <p className="font-mono text-xs text-navy-400">{d.memberId}</p>
                    {d.city && <p className="text-xs text-navy-500">{d.city}</p>}
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <span className="rounded-full bg-red-50 px-2 py-0.5 text-xs font-bold text-red-700">{d.bloodGroup}</span>
                    <a href={`tel:${d.mobile}`} className="flex items-center gap-1 text-xs font-medium text-navy-700 hover:text-navy-900">
                      <Phone size={12} />
                      {d.mobile}
                    </a>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </MemberPageShell>
  );
}
