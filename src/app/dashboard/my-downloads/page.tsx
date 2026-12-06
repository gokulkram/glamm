import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { Download, ArrowRight, Gift } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getChatContacts } from "@/lib/chat";
import { getPlans } from "@/lib/plans";
import { downloadStepHref } from "@/lib/pending-downloads";
import { MemberPageShell } from "@/components/dashboard/member-page-shell";
import { BackToDashboardLink } from "@/components/dashboard/back-to-dashboard-link";

const purposeLabels: Record<string, string> = {
  REGISTRATION_DIRECT: "Direct Entry registration",
  REGISTRATION_RE: "Re-Registration",
  REGISTRATION_REFERRAL: "Referral Entry registration",
  REGISTRATION_MEMBER_CREATED: "Customer registration",
};

export default async function MyDownloadsPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/dashboard/my-downloads");
  if (session.user.role === "SUPER_ADMIN") redirect("/admin");

  const { user } = session;
  const isMember = user.role === "MEMBER";

  const [entitlements, pendingSelectionOrders, treePlacement, teamContacts, plans] = await Promise.all([
    prisma.downloadEntitlement.findMany({
      where: { userId: user.id },
      include: { product: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.order.findMany({
      where: { userId: user.id, status: "PAID", purpose: { startsWith: "REGISTRATION_" }, entitlement: null },
      orderBy: { createdAt: "desc" },
    }),
    isMember ? prisma.treePlacement.findUnique({ where: { userId: user.id } }) : null,
    isMember ? getChatContacts(user.id) : [],
    getPlans(),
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
      <h1 className="text-2xl font-semibold text-navy-900">My Downloads</h1>
      <p className="mt-1 text-sm text-navy-600">Every product you can download, and how many downloads you have left.</p>

      {pendingSelectionOrders.length > 0 && (
        <div className="mt-6 space-y-2">
          {pendingSelectionOrders.map((order) => (
            <div
              key={order.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-gold-200 bg-gold-50/60 p-4 text-sm"
            >
              <span className="flex items-center gap-2 text-navy-900">
                <Gift size={16} className="text-gold-600" />
                {purposeLabels[order.purpose] ?? order.purpose} — no product selected yet
              </span>
              <Link
                href={downloadStepHref(order.id)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-navy-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-navy-800"
              >
                Choose your product
                <ArrowRight size={13} />
              </Link>
            </div>
          ))}
        </div>
      )}

      {entitlements.length === 0 && pendingSelectionOrders.length === 0 ? (
        <p className="mt-6 text-sm text-navy-600">
          No products selected yet.{" "}
          <Link href="/dashboard/products" className="underline">Browse the product gallery</Link> once you
          have a paid order.
        </p>
      ) : entitlements.length > 0 ? (
        <ul className="mt-6 space-y-2">
          {entitlements.map((entitlement) => {
            const exhausted = entitlement.downloadsUsed >= entitlement.maxDownloads;
            return (
              <li
                key={entitlement.id}
                className="flex items-center justify-between rounded-lg border border-teal-100 bg-teal-50/40 p-4 text-sm"
              >
                <span className="flex items-center gap-2 text-navy-900">
                  <Download size={16} className="text-teal-600" />
                  {entitlement.product.name}
                </span>
                <span className="flex items-center gap-3">
                  <span className={exhausted ? "text-rose-600" : "text-navy-700"}>
                    {entitlement.downloadsUsed}/{entitlement.maxDownloads} downloads used
                  </span>
                  <Link href={`/orders/${entitlement.orderId}`} className="font-medium text-navy-700 underline">
                    Open order
                  </Link>
                </span>
              </li>
            );
          })}
        </ul>
      ) : null}

      {plans.length > 0 && (
        <div className="mt-12">
          <h2 className="text-lg font-semibold text-navy-900">Business Plan</h2>
          <div className="mt-4 grid gap-5 sm:grid-cols-2">
            {plans.map((plan) => (
              <a
                key={plan.id}
                href={plan.imageUrl}
                target="_blank"
                rel="noreferrer"
                className="card-hover block overflow-hidden rounded-2xl border border-navy-100 bg-white shadow-sm"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={plan.imageUrl} alt={plan.title ?? "Plan"} className="h-56 w-full object-cover" />
                {plan.title && <p className="p-3 text-sm font-medium text-navy-800">{plan.title}</p>}
              </a>
            ))}
          </div>
        </div>
      )}
    </MemberPageShell>
  );
}
