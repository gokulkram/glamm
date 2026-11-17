import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { Download } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getChatContacts } from "@/lib/chat";
import { MemberPageShell } from "@/components/dashboard/member-page-shell";
import { BackToDashboardLink } from "@/components/dashboard/back-to-dashboard-link";

export default async function MyDownloadsPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/dashboard/my-downloads");
  if (session.user.role === "SUPER_ADMIN") redirect("/admin");

  const { user } = session;
  const isMember = user.role === "MEMBER";

  const [entitlements, treePlacement, teamContacts] = await Promise.all([
    prisma.downloadEntitlement.findMany({
      where: { userId: user.id },
      include: { product: true },
      orderBy: { createdAt: "desc" },
    }),
    isMember ? prisma.treePlacement.findUnique({ where: { userId: user.id } }) : null,
    isMember ? getChatContacts(user.id) : [],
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

      {entitlements.length === 0 ? (
        <p className="mt-6 text-sm text-navy-600">
          No products selected yet.{" "}
          <Link href="/dashboard/products" className="underline">Browse the product gallery</Link> once you
          have a paid order.
        </p>
      ) : (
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
      )}
    </MemberPageShell>
  );
}
