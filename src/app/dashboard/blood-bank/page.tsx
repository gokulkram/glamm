import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { Droplet, Search, Users } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getChatContacts } from "@/lib/chat";
import { getOpenBloodRequests } from "@/lib/blood-bank";
import { MemberPageShell } from "@/components/dashboard/member-page-shell";
import { BloodBankSubNav } from "@/components/blood-bank/blood-bank-sub-nav";
import { DonorAvailabilityToggle } from "@/components/blood-bank/donor-availability-toggle";

export default async function BloodBankHomePage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/dashboard/blood-bank");
  if (session.user.role === "SUPER_ADMIN") redirect("/admin");

  const { user } = session;
  const isMember = user.role === "MEMBER";

  const [treePlacement, teamContacts, profile, openRequests] = await Promise.all([
    isMember ? prisma.treePlacement.findUnique({ where: { userId: user.id } }) : null,
    isMember ? getChatContacts(user.id) : [],
    isMember ? prisma.memberProfile.findUnique({ where: { userId: user.id } }) : null,
    isMember ? getOpenBloodRequests() : [],
  ]);

  return (
    <MemberPageShell
      name={user.name}
      memberId={user.memberId}
      isMember={isMember}
      level={treePlacement?.level ?? null}
      teamContacts={teamContacts}
    >
      <div className="overflow-hidden rounded-2xl bg-gradient-to-r from-red-700 to-rose-600 px-6 py-6 text-white shadow-sm">
        <div className="flex flex-wrap items-center gap-4">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/15">
            <Droplet size={28} />
          </span>
          <div>
            <h1 className="text-lg font-bold tracking-wide sm:text-xl">🩸 Blood Bank</h1>
            <p className="mt-1 text-sm text-white/85">
              Need blood, or can you donate? Find a match within the community, near you.
            </p>
          </div>
        </div>
      </div>

      <div className="mt-6">
        <BloodBankSubNav />
      </div>

      {!isMember ? (
        <p className="mt-6 text-sm text-navy-600">Only registered members can use Blood Bank.</p>
      ) : (
        <>
          <div className="mt-6">
            <DonorAvailabilityToggle initialAvailable={profile?.availableToDonateBlood ?? false} hasBloodGroup={!!profile?.bloodGroup} />
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <Link
              href="/dashboard/blood-bank/find"
              className="card-hover flex items-start gap-3 rounded-xl border border-navy-100 bg-white p-5 shadow-sm"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-red-100 text-red-600">
                <Search size={18} />
              </span>
              <div>
                <h2 className="text-sm font-semibold text-navy-900">Find donors</h2>
                <p className="mt-1 text-xs text-navy-500">
                  Search by blood group and location to find members who can donate.
                </p>
              </div>
            </Link>
            <Link
              href="/dashboard/blood-bank/requests"
              className="card-hover flex items-start gap-3 rounded-xl border border-navy-100 bg-white p-5 shadow-sm"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-rose-100 text-rose-600">
                <Users size={18} />
              </span>
              <div>
                <h2 className="text-sm font-semibold text-navy-900">Community requests</h2>
                <p className="mt-1 text-xs text-navy-500">
                  See open blood requests from other members and offer to help.
                </p>
              </div>
            </Link>
          </div>

          <div className="mt-10">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-navy-900">Open requests right now</h2>
              <Link href="/dashboard/blood-bank/requests" className="text-sm font-medium text-navy-700 underline">
                See all
              </Link>
            </div>
            {openRequests.length === 0 ? (
              <p className="mt-2 text-sm text-navy-500">No open requests at the moment.</p>
            ) : (
              <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {openRequests.slice(0, 3).map((r) => (
                  <div key={r.id} className="rounded-xl border border-navy-100 bg-white p-4 shadow-sm">
                    <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2 py-0.5 text-xs font-bold text-red-700">
                      {r.bloodGroup}
                    </span>
                    <p className="mt-2 text-sm font-medium text-navy-900">{r.location}</p>
                    <p className="text-xs text-navy-500">Requested by {r.requester.name}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      <p className="mt-10 text-xs text-navy-500">
        Blood Bank facilitates introductions only — this platform is not a medical provider and
        does not verify blood test results or eligibility. Always follow proper medical screening
        before any donation.
      </p>
    </MemberPageShell>
  );
}
