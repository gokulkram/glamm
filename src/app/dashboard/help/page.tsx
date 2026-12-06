import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { FileText, ShieldCheck, RotateCcw, LifeBuoy, MapPin } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { COMPANY_NAME, COMPANY_ADDRESS } from "@/lib/company";
import { MemberPageShell } from "@/components/dashboard/member-page-shell";
import { getChatContacts } from "@/lib/chat";

const POLICY_LINKS = [
  { href: "/terms", label: "Terms & Conditions", icon: FileText },
  { href: "/privacy", label: "Privacy Policy", icon: ShieldCheck },
  { href: "/refund-policy", label: "Refund Policy", icon: RotateCcw },
];

export default async function HelpPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/dashboard/help");

  const isMember = session.user.role === "MEMBER";
  const [placement, teamContacts] = await Promise.all([
    prisma.treePlacement.findUnique({ where: { userId: session.user.id } }),
    isMember ? getChatContacts(session.user.id) : [],
  ]);

  return (
    <MemberPageShell
      name={session.user.name}
      memberId={session.user.memberId}
      isMember={isMember}
      level={placement?.level ?? null}
      teamContacts={teamContacts}
    >
      <h1 className="text-2xl font-semibold text-navy-900">Help</h1>
      <p className="mt-1 text-sm text-navy-600">Company policies and how to reach support.</p>

      <div className="mt-6">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-navy-500">Company policy</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          {POLICY_LINKS.map((link) => {
            const Icon = link.icon;
            return (
              <Link
                key={link.href}
                href={link.href}
                className="flex items-center gap-2 rounded-lg border border-navy-100 bg-white p-4 text-sm font-medium text-navy-800 shadow-sm hover:bg-navy-50"
              >
                <Icon size={16} className="text-navy-500" />
                {link.label}
              </Link>
            );
          })}
        </div>
      </div>

      <div className="mt-8">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-navy-500">Support</h2>
        <div className="mt-3 rounded-lg border border-rose-100 bg-rose-50/40 p-4">
          <p className="flex items-center gap-2 text-sm font-medium text-navy-900">
            <LifeBuoy size={16} className="text-rose-600" />
            Need help with an order, payment, or your account?
          </p>
          <p className="mt-1 text-sm text-navy-600">
            Raise a support ticket and our team will respond — you can track replies from the
            same page.
          </p>
          <Link
            href="/dashboard/support"
            className="mt-3 inline-block rounded-lg bg-navy-900 px-4 py-2 text-sm font-medium text-white shadow-sm transition-all hover:-translate-y-0.5 hover:bg-navy-800 hover:shadow-md"
          >
            Go to support tickets
          </Link>
        </div>
      </div>

      <div className="mt-8">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-navy-500">Reach us</h2>
        <div className="mt-3 flex items-start gap-3 rounded-lg border border-navy-100 bg-navy-50 p-4 text-sm text-navy-700">
          <MapPin size={18} className="mt-0.5 shrink-0 text-navy-500" />
          <div>
            <p className="font-semibold text-navy-900">{COMPANY_NAME}</p>
            <p>{COMPANY_ADDRESS}</p>
          </div>
        </div>
      </div>
    </MemberPageShell>
  );
}
