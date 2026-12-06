import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getChatContacts } from "@/lib/chat";
import { ReferralEntryForm } from "@/components/registration/referral-entry-form";
import { getRegistrationOrderAmountInr } from "@/lib/registration/order";
import { MemberPageShell } from "@/components/dashboard/member-page-shell";
import { BackToDashboardLink } from "@/components/dashboard/back-to-dashboard-link";

/**
 * Member menu → Registration → Referral Registration. The Referral Entry form,
 * shown inside the member dashboard like Re-Registration, with the signed-in
 * member's own Member ID filled in as the referrer — or the `ref` code from a
 * link (e.g. a tree node or leg slot), when the member opened one. The member
 * stays signed in after submitting and lands on the new order's share details
 * (see registration.ts). Signed-in members visiting the public /register/referral
 * page are sent here so the form always opens inside the member layout.
 */
export default async function MemberReferralRegistrationPage({
  searchParams,
}: {
  searchParams: Promise<{ ref?: string }>;
}) {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/dashboard/register/referral");
  const { ref } = await searchParams;
  const referrerCode = ref?.trim() || session.user.memberId;

  const isMember = session.user.role === "MEMBER";
  const [amountInr, treePlacement, teamContacts] = await Promise.all([
    getRegistrationOrderAmountInr(),
    isMember ? prisma.treePlacement.findUnique({ where: { userId: session.user.id } }) : null,
    isMember ? getChatContacts(session.user.id) : [],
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
      <h1 className="text-2xl font-semibold text-navy-900">Referral Registration</h1>
      <p className="mt-2 text-sm text-navy-600">
        Register a new member under {referrerCode === session.user.memberId ? "your referral" : "referrer"} ({referrerCode}).
        They&apos;ll get their own account, and you&apos;ll get their details to share once it&apos;s done.
      </p>
      <div className="mt-6 max-w-lg rounded-xl border border-navy-100 bg-white p-6 shadow-sm">
        <ReferralEntryForm amountInr={amountInr} initialCode={referrerCode} />
      </div>
    </MemberPageShell>
  );
}
