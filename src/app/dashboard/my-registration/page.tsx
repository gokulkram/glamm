import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getChatContacts } from "@/lib/chat";
import { MemberPageShell } from "@/components/dashboard/member-page-shell";
import { BackToDashboardLink } from "@/components/dashboard/back-to-dashboard-link";

const STATUS_STYLES: Record<string, string> = {
  ACTIVE: "bg-green-100 text-green-700",
  PENDING: "bg-amber-100 text-amber-700",
  SUSPENDED: "bg-rose-100 text-rose-700",
  INACTIVE: "bg-navy-100 text-navy-600",
};

function StatusPill({ status }: { status: string }) {
  return (
    <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_STYLES[status] ?? "bg-navy-100 text-navy-600"}`}>
      {status}
    </span>
  );
}

export default async function MyRegistrationPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/dashboard/my-registration");
  if (session.user.role === "SUPER_ADMIN") redirect("/admin");

  const { user } = session;
  const isMember = user.role === "MEMBER";

  const [treePlacement, teamContacts, registration, fullUser] = await Promise.all([
    isMember ? prisma.treePlacement.findUnique({ where: { userId: user.id } }) : null,
    isMember ? getChatContacts(user.id) : [],
    prisma.registration.findFirst({
      where: { userId: user.id },
      include: { sponsor: { select: { memberId: true, name: true } }, order: { include: { invoice: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.user.findUnique({ where: { id: user.id }, select: { status: true } }),
  ]);

  return (
    <MemberPageShell
      name={user.name}
      memberId={user.memberId}
      isMember={isMember}
      level={treePlacement?.level ?? null}
      teamContacts={teamContacts}
    >
      <BackToDashboardLink />
      <h1 className="text-2xl font-semibold text-navy-900">My Registration</h1>
      <p className="mt-1 text-sm text-navy-600">Your registration record on file.</p>

      <div className="mt-6 max-w-lg space-y-3 rounded-2xl border border-navy-100 bg-white p-6 shadow-premium">
        <Row label="Member ID" value={user.memberId} />
        <Row label="Registration Date" value={registration ? registration.createdAt.toLocaleDateString("en-IN") : "—"} />
        <Row label="Sponsor ID" value={registration?.sponsor ? `${registration.sponsor.memberId} · ${registration.sponsor.name}` : "— (Direct Entry, no sponsor)"} />
        <Row label="Registration Status" value={registration ? <StatusPill status={registration.status} /> : "—"} />
        <Row label="Account Status" value={<StatusPill status={fullUser?.status ?? user.status} />} />
      </div>

      <div className="mt-6 max-w-lg rounded-2xl border border-navy-100 bg-white p-6 shadow-premium">
        <h2 className="text-sm font-semibold text-navy-900">Registration Payment Receipt</h2>
        {registration?.order ? (
          registration.order.invoice ? (
            <Link href={`/invoices/${registration.order.invoice.id}`} className="mt-2 inline-block text-sm font-medium text-indigo-600 hover:text-indigo-800">
              View invoice →
            </Link>
          ) : (
            <Link href={`/orders/${registration.order.id}`} className="mt-2 inline-block text-sm font-medium text-indigo-600 hover:text-indigo-800">
              View order status →
            </Link>
          )
        ) : (
          <p className="mt-1 text-sm text-navy-500">No registration order found.</p>
        )}
      </div>
    </MemberPageShell>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between text-sm">
      <span className="text-navy-500">{label}</span>
      <span className="font-medium text-navy-900">{value}</span>
    </div>
  );
}
