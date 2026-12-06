import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { DashboardShell, type NavItem } from "@/components/dashboard/dashboard-shell";

const navItems: NavItem[] = [
  { href: "/admin", label: "Dashboard", icon: "LayoutDashboard" },
  { href: "/admin/members", label: "Members", icon: "Users" },
  { href: "/admin/products", label: "Products", icon: "Package" },
  { href: "/admin/orders", label: "Orders", icon: "Receipt" },
  { href: "/admin/genealogy", label: "Genealogy", icon: "Network" },
  { href: "/admin/referral-management", label: "Referral", icon: "Share2" },
  { href: "/admin/points", label: "Points Ledgers", icon: "Coins" },
  { href: "/admin/reward-rules", label: "Reward Rules", icon: "ShieldCheck" },
  { href: "/admin/tickets", label: "Support", icon: "LifeBuoy" },
  { href: "/admin/reports", label: "Reports", icon: "BarChart3" },
  { href: "/admin/payment-management", label: "Payment", icon: "CreditCard" },
  { href: "/admin/withdrawal-management", label: "Withdrawal", icon: "Landmark" },
  { href: "/admin/audit-log", label: "Audit Log", icon: "ScrollText" },
  { href: "/admin/security-administration", label: "Security", icon: "ShieldAlert" },
  { href: "/admin/settings", label: "Settings", icon: "Settings" },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  return (
    <DashboardShell
      navItems={navItems}
      userLabel={session.user.name ?? session.user.email ?? "Admin"}
      roleLabel="Super Admin"
      homeHref="/admin"
    >
      {children}
    </DashboardShell>
  );
}
