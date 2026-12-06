import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { getServerSession, type Session } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getChatContacts } from "@/lib/chat";
import { MemberPageShell } from "@/components/dashboard/member-page-shell";
import { BackToDashboardLink } from "@/components/dashboard/back-to-dashboard-link";
import { WalletTabs } from "@/components/wallet/wallet-tabs";

/** Signed-in member (or customer) for a wallet page; admins go to /admin. */
export async function requireWalletUser(path: string): Promise<Session["user"]> {
  const session = await getServerSession(authOptions);
  if (!session) redirect(`/login?callbackUrl=${encodeURIComponent(path)}`);
  if (session.user.role === "SUPER_ADMIN") redirect("/admin");
  return session.user;
}

/** Member layout + "My Wallet" heading + wallet tabs, shared by every wallet page. */
export async function WalletPage({
  user,
  title,
  description,
  children,
}: {
  user: Session["user"];
  title: string;
  description?: string;
  children: ReactNode;
}) {
  const isMember = user.role === "MEMBER";
  const [treePlacement, teamContacts] = await Promise.all([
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
      <p className="text-xs font-semibold uppercase tracking-wider text-navy-400">My Wallet</p>
      <h1 className="text-2xl font-semibold text-navy-900">{title}</h1>
      {description && <p className="mt-1 text-sm text-navy-600">{description}</p>}
      <WalletTabs />
      <div className="mt-6">{children}</div>
    </MemberPageShell>
  );
}
