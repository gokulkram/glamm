import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getChatContacts } from "@/lib/chat";
import { MemberCreatedForm } from "@/components/registration/member-created-form";
import { getRegistrationOrderAmountInr } from "@/lib/registration/order";
import { MemberPageShell } from "@/components/dashboard/member-page-shell";
import { BackToDashboardLink } from "@/components/dashboard/back-to-dashboard-link";

export default async function MemberCreatedRegistrationPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/dashboard/register/member-created");
  if (session.user.role !== "MEMBER") redirect("/dashboard");

  const [amountInr, treePlacement, teamContacts] = await Promise.all([
    getRegistrationOrderAmountInr(),
    prisma.treePlacement.findUnique({ where: { userId: session.user.id } }),
    getChatContacts(session.user.id),
  ]);

  return (
    <MemberPageShell
      name={session.user.name}
      memberId={session.user.memberId}
      isMember
      level={treePlacement?.level ?? null}
      teamContacts={teamContacts}
    >
      <BackToDashboardLink />
      <h1 className="text-2xl font-semibold text-navy-900">Register a customer</h1>
      <p className="mt-2 text-sm text-navy-600">
        Enter the customer&apos;s details with their explicit consent. We&apos;ll give you a payment
        link to share with them — their account activates once they pay.
      </p>
      <div className="mt-6 max-w-md rounded-xl border border-navy-100 bg-white p-6 shadow-sm">
        <MemberCreatedForm amountInr={amountInr} />
      </div>
    </MemberPageShell>
  );
}
