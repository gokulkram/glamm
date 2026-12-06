import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { DashboardShell, type NavItem } from "@/components/dashboard/dashboard-shell";
import { countPendingPhotoApprovals } from "@/lib/photo-approval";
import { getListA } from "@/lib/tree/matching";
import { countWaitingForPayment, deactivateExpiredUnpaidRegistrationsThrottled } from "@/lib/waiting-payment";
import { AdminNotificationBell } from "@/components/admin/admin-notification-bell";
import { AdminLoginNotice } from "@/components/admin/admin-login-notice";

const navItems: NavItem[] = [
  { href: "/admin", label: "Dashboard", icon: "LayoutDashboard" },
  { href: "/admin/members", label: "Members", icon: "Users" },
  { href: "/admin/waiting-payment", label: "Pending Payment", icon: "Hourglass" },
  { href: "/admin/approvals", label: "Approval", icon: "ImageUp" },
  { href: "/admin/orders", label: "Orders", icon: "Receipt" },
  { href: "/admin/genealogy", label: "Genealogy", icon: "Network" },
  { href: "/admin/referral-management", label: "Referral", icon: "Share2" },
  { href: "/admin/points", label: "Points Ledgers", icon: "Coins" },
  { href: "/admin/benefit-achiever", label: "Achiever", icon: "Gift" },
  { href: "/admin/payment-management", label: "Payment", icon: "CreditCard" },
  { href: "/admin/withdrawal-management", label: "Withdrawal", icon: "Landmark" },
  { href: "/admin/reports", label: "Reports", icon: "BarChart3" },
  { href: "/admin/tickets", label: "Support", icon: "LifeBuoy" },
  { href: "/admin/compliance", label: "Compliance", icon: "Scale" },
  { href: "/admin/security-administration", label: "Security", icon: "ShieldAlert" },
  { href: "/admin/settings", label: "Settings", icon: "Settings" },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  // Red counts on the nav icons: photos to approve, and paid Direct Entry members waiting to be matched.
  await deactivateExpiredUnpaidRegistrationsThrottled();
  const [pendingPhotos, awaitingMatch, awaitingPayment] = await Promise.all([
    countPendingPhotoApprovals(),
    getListA(),
    countWaitingForPayment(),
  ]);
  const badges: Record<string, number> = {
    "/admin/approvals": pendingPhotos,
    "/admin/members": awaitingMatch.length,
    "/admin/waiting-payment": awaitingPayment,
  };
  const items = navItems.map((item) => (badges[item.href] ? { ...item, badge: badges[item.href] } : item));

  return (
    <DashboardShell
      navItems={items}
      userLabel={session.user.name ?? session.user.email ?? "Admin"}
      roleLabel="Super Admin"
      homeHref="/admin"
      headerActions={<AdminNotificationBell />}
    >
      {children}
      <AdminLoginNotice />
    </DashboardShell>
  );
}
