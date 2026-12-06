import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { MemberShell } from "@/components/dashboard/member-shell";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/dashboard");
  if (session.user.role === "SUPER_ADMIN") redirect("/admin");

  const isMember = session.user.role === "MEMBER";

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { photoUrl: true },
  });

  return (
    <MemberShell
      userLabel={session.user.name ?? session.user.email ?? "Member"}
      photoUrl={user?.photoUrl ?? null}
      audience={isMember ? "member" : "customer"}
    >
      {children}
    </MemberShell>
  );
}
