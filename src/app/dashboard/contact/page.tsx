import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { MapPin, Mail } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getChatContacts } from "@/lib/chat";
import { COMPANY_NAME, COMPANY_ADDRESS } from "@/lib/company";
import { MemberPageShell } from "@/components/dashboard/member-page-shell";
import { GrievanceContact } from "@/components/layout/grievance-contact";
import { MailboxForm } from "@/components/support/mailbox-form";

export default async function ContactPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/dashboard/contact");
  if (session.user.role === "SUPER_ADMIN") redirect("/admin");

  const { user } = session;
  const isMember = user.role === "MEMBER";

  const [treePlacement, teamContacts, messages, categories] = await Promise.all([
    isMember ? prisma.treePlacement.findUnique({ where: { userId: user.id } }) : null,
    isMember ? getChatContacts(user.id) : [],
    prisma.supportTicket.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 10 }),
    prisma.supportCategory.findMany({ where: { isActive: true }, orderBy: { name: "asc" } }),
  ]);

  return (
    <MemberPageShell
      name={user.name}
      memberId={user.memberId}
      isMember={isMember}
      level={treePlacement?.level ?? null}
      teamContacts={teamContacts}
    >
      <h1 className="text-2xl font-semibold text-navy-900">Contact</h1>
      <p className="mt-1 text-sm text-navy-600">Our office details, and a direct line to share feedback or concerns.</p>

      <div className="mt-6 flex items-start gap-3 rounded-xl border border-navy-100 bg-white p-5 shadow-sm">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-100 text-blue-600">
          <MapPin size={18} />
        </span>
        <div>
          <h2 className="text-sm font-semibold text-navy-900">Office address</h2>
          <p className="mt-1 text-sm text-navy-700">{COMPANY_NAME}</p>
          <p className="text-sm text-navy-600">{COMPANY_ADDRESS}</p>
        </div>
      </div>

      <GrievanceContact />

      <div className="mt-8 rounded-2xl border border-navy-100 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-indigo-100 text-indigo-600">
            <Mail size={18} />
          </span>
          <div>
            <h2 className="text-sm font-semibold text-navy-900">Mailbox</h2>
            <p className="text-xs text-navy-500">
              Share your feedback and concerns with the company via email. A response will be sent
              to your registered email address.
            </p>
          </div>
        </div>
        <div className="mt-4">
          <MailboxForm categories={categories} />
        </div>
      </div>

      {messages.length > 0 && (
        <div className="mt-8">
          <h2 className="text-lg font-semibold text-navy-900">Your messages</h2>
          <ul className="mt-3 space-y-2">
            {messages.map((m) => (
              <li key={m.id} className="rounded-lg border border-navy-100 bg-white p-4">
                <Link href={`/dashboard/support/${m.id}`} className="font-medium text-navy-900 underline">
                  {m.subject}
                </Link>
                <p className="mt-1 text-xs text-navy-500">
                  {m.status} · {m.createdAt.toLocaleDateString("en-IN")}
                </p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </MemberPageShell>
  );
}
