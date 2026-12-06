import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { MemberShell } from "@/components/dashboard/member-shell";
import { getRequiredPaymentOrderId } from "@/lib/waiting-payment";
import { ownerViewPhotoUrl } from "@/lib/photo-approval";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/dashboard");
  if (session.user.role === "SUPER_ADMIN") redirect("/admin");

  const isMember = session.user.role === "MEMBER";

  // A member whose registration isn't paid yet can only see their payment
  // page; the rest of the member area opens once the payment is completed.
  const [user, requiredPaymentOrderId] = await Promise.all([
    prisma.user.findUnique({ where: { id: session.user.id }, select: { photoUrl: true, pendingPhotoUrl: true } }),
    getRequiredPaymentOrderId(session.user.id),
  ]);
  if (requiredPaymentOrderId) redirect(`/orders/${requiredPaymentOrderId}`);

  return (
    <MemberShell
      userLabel={session.user.name ?? session.user.email ?? "Member"}
      photoUrl={user ? ownerViewPhotoUrl(user) : null}
      audience={isMember ? "member" : "customer"}
    >
      {children}
    </MemberShell>
  );
}
