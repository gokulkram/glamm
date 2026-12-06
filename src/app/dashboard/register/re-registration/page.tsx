import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getChatContacts } from "@/lib/chat";
import { ReRegistrationForm } from "@/components/registration/re-registration-button";
import { getReEntryCandidatesInDownline } from "@/lib/reentry/candidates";
import { getRegistrationOrderAmountInr } from "@/lib/registration/order";
import { MemberPageShell } from "@/components/dashboard/member-page-shell";
import { BackToDashboardLink } from "@/components/dashboard/back-to-dashboard-link";

export default async function ReRegistrationPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/dashboard/register/re-registration");

  const isMember = session.user.role === "MEMBER";

  const [amountInr, priorRegistration, treePlacement, teamContacts, candidates, me] = await Promise.all([
    getRegistrationOrderAmountInr(),
    prisma.registration.findFirst({ where: { userId: session.user.id } }),
    isMember ? prisma.treePlacement.findUnique({ where: { userId: session.user.id } }) : null,
    isMember ? getChatContacts(session.user.id) : [],
    isMember ? getReEntryCandidatesInDownline(session.user.id) : [],
    prisma.user.findUnique({ where: { id: session.user.id }, select: { mobile: true } }),
  ]);

  return (
    <MemberPageShell
      name={session.user.name}
      memberId={session.user.memberId}
      isMember={isMember}
      level={treePlacement?.level ?? null}
      teamContacts={teamContacts}
    >
      <BackToDashboardLink />
      <h1 className="text-2xl font-semibold text-navy-900">Re-Registration</h1>
      <p className="mt-2 text-sm text-navy-600">
        Place a new ₹{amountInr} order under your existing account ({session.user.memberId}) for a
        fresh re-entry position with its own 3 legs, plus one more product download.
      </p>
      <div className="mt-6 max-w-lg rounded-xl border border-navy-100 bg-white p-6 shadow-sm">
        {priorRegistration ? (
          <ReRegistrationForm amountInr={amountInr} candidates={candidates} currentMobile={me?.mobile ?? ""} />
        ) : (
          <p className="text-sm text-navy-600">
            No prior registration was found on this account. Use Direct Entry instead.
          </p>
        )}
      </div>
    </MemberPageShell>
  );
}
