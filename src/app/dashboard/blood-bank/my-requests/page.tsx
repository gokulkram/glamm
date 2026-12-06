import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getChatContacts } from "@/lib/chat";
import { getMyBloodRequests } from "@/lib/blood-bank";
import { MemberPageShell } from "@/components/dashboard/member-page-shell";
import { BloodBankSubNav } from "@/components/blood-bank/blood-bank-sub-nav";
import { AcceptDonorButton, MarkDonatedButton } from "@/components/blood-bank/blood-request-actions";

const DEFAULT_AVATAR = "/avatars/default-avatar.svg";

const STATUS_BADGE: Record<string, string> = {
  OPEN: "bg-amber-100 text-amber-700",
  FULFILLED: "bg-green-100 text-green-700",
  CANCELLED: "bg-navy-100 text-navy-600",
};

const RESPONSE_BADGE: Record<string, string> = {
  OFFERED: "bg-navy-100 text-navy-600",
  ACCEPTED: "bg-blue-100 text-blue-700",
  DONATED: "bg-green-100 text-green-700",
  DECLINED: "bg-red-100 text-red-700",
};

export default async function MyBloodRequestsPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/dashboard/blood-bank/my-requests");
  if (session.user.role === "SUPER_ADMIN") redirect("/admin");

  const { user } = session;
  const isMember = user.role === "MEMBER";

  const [treePlacement, teamContacts, myRequests] = await Promise.all([
    isMember ? prisma.treePlacement.findUnique({ where: { userId: user.id } }) : null,
    isMember ? getChatContacts(user.id) : [],
    isMember ? getMyBloodRequests(user.id) : [],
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
      <p className="mt-1 text-sm text-navy-600">Requests you&apos;ve posted, and who has offered to help.</p>

      <div className="mt-6">
        <BloodBankSubNav />
      </div>

      {myRequests.length === 0 ? (
        <p className="mt-6 text-sm text-navy-500">
          You haven&apos;t posted a blood request yet. Post one from the{" "}
          <a href="/dashboard/blood-bank/requests" className="underline">
            Blood Requests
          </a>{" "}
          page.
        </p>
      ) : (
        <div className="mt-6 space-y-5">
          {myRequests.map((r) => (
            <div key={r.id} className="rounded-xl border border-navy-100 bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-red-50 px-2 py-0.5 text-xs font-bold text-red-700">{r.bloodGroup}</span>
                  <span className="text-sm font-medium text-navy-900">{r.location}</span>
                </div>
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_BADGE[r.status]}`}>{r.status}</span>
              </div>
              {r.notes && <p className="mt-1 text-xs text-navy-500">{r.notes}</p>}

              <div className="mt-4">
                <p className="text-xs font-medium uppercase tracking-wide text-navy-500">
                  Responders ({r.responses.length})
                </p>
                {r.responses.length === 0 ? (
                  <p className="mt-1 text-sm text-navy-500">No one has offered yet.</p>
                ) : (
                  <div className="mt-2 space-y-2">
                    {r.responses.map((resp) => (
                      <div key={resp.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-navy-100 p-2.5">
                        <div className="flex items-center gap-2">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={resp.donor.photoUrl ?? DEFAULT_AVATAR} alt="" className="h-8 w-8 rounded-full object-cover" />
                          <div>
                            <p className="text-sm font-medium text-navy-900">{resp.donor.name}</p>
                            <p className="text-xs text-navy-500">{resp.donor.mobile}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${RESPONSE_BADGE[resp.status]}`}>{resp.status}</span>
                          {resp.status === "OFFERED" && <AcceptDonorButton responseId={resp.id} />}
                          {resp.status === "ACCEPTED" && <MarkDonatedButton responseId={resp.id} />}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </MemberPageShell>
  );
}
