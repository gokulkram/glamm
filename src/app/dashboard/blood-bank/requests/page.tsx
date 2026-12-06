import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getChatContacts } from "@/lib/chat";
import { getOpenBloodRequests } from "@/lib/blood-bank";
import { MemberPageShell } from "@/components/dashboard/member-page-shell";
import { BloodBankSubNav } from "@/components/blood-bank/blood-bank-sub-nav";
import { BloodRequestForm } from "@/components/blood-bank/blood-request-form";
import { RespondButton } from "@/components/blood-bank/blood-request-actions";

const DEFAULT_AVATAR = "/avatars/default-avatar.svg";

export default async function BloodRequestsPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/dashboard/blood-bank/requests");
  if (session.user.role === "SUPER_ADMIN") redirect("/admin");

  const { user } = session;
  const isMember = user.role === "MEMBER";

  const [treePlacement, teamContacts, requests] = await Promise.all([
    isMember ? prisma.treePlacement.findUnique({ where: { userId: user.id } }) : null,
    isMember ? getChatContacts(user.id) : [],
    isMember ? getOpenBloodRequests(user.id) : [],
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
      <p className="mt-1 text-sm text-navy-600">Open requests from other members — offer to help if you can.</p>

      <div className="mt-6">
        <BloodBankSubNav />
      </div>

      <div className="mt-6 rounded-xl border border-navy-100 bg-white p-5 shadow-sm">
        <h2 className="text-sm font-semibold text-navy-900">Post a blood request</h2>
        <div className="mt-3">
          <BloodRequestForm />
        </div>
      </div>

      <div className="mt-8">
        <h2 className="text-lg font-semibold text-navy-900">Open requests</h2>
        {requests.length === 0 ? (
          <p className="mt-2 text-sm text-navy-500">No open requests right now.</p>
        ) : (
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {requests.map((r) => (
              <div key={r.id} className="flex flex-col gap-3 rounded-xl border border-navy-100 bg-white p-4 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-red-50 px-2 py-0.5 text-xs font-bold text-red-700">{r.bloodGroup}</span>
                  <span className="text-xs text-navy-400">{new Date(r.createdAt).toLocaleDateString()}</span>
                </div>
                <div className="flex items-center gap-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={r.requester.photoUrl ?? DEFAULT_AVATAR} alt="" className="h-8 w-8 rounded-full object-cover" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-navy-900">{r.requester.name}</p>
                    <p className="font-mono text-xs text-navy-400">{r.requester.memberId}</p>
                  </div>
                </div>
                <p className="text-sm text-navy-700">{r.location}</p>
                {r.notes && <p className="text-xs text-navy-500">{r.notes}</p>}
                <RespondButton requestId={r.id} />
              </div>
            ))}
          </div>
        )}
      </div>
    </MemberPageShell>
  );
}
