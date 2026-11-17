import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import {
  Receipt,
  CalendarCheck,
  CheckCircle2,
  XCircle,
  Hourglass,
  ShieldCheck,
  RotateCw,
  Settings,
  BarChart3,
  Download,
  ArrowRight,
} from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { StatCard, STAT_COLORS, type StatColor } from "@/components/ui/stat-card";

export default async function PaymentManagementPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/payment-management");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const [totalTransactions, successfulCount, failedCount, pendingCount] = await Promise.all([
    prisma.order.count(),
    prisma.order.count({ where: { status: "PAID" } }),
    prisma.order.count({ where: { status: "FAILED" } }),
    prisma.order.count({ where: { status: { in: ["CREATED", "PENDING"] } } }),
  ]);

  return (
    <div className="w-full px-4 py-12 sm:px-6 lg:px-10">
      <h1 className="text-2xl font-semibold text-navy-900">Payment Management</h1>
      <p className="mt-1 text-sm text-navy-600">
        Order and payment-gateway transactions — separate from{" "}
        <Link href="/admin/payments" className="underline">
          Member Payments
        </Link>{" "}
        (real payments recorded as made to members).
      </p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={Receipt} label="Total transactions" value={totalTransactions} color="blue" href="/admin/orders" />
        <StatCard icon={CheckCircle2} label="Successful payments" value={successfulCount} color="green" href="/admin/orders?status=PAID" />
        <StatCard icon={XCircle} label="Failed payments" value={failedCount} color="rose" href="/admin/orders?status=FAILED" />
        <StatCard icon={Hourglass} label="Pending payments" value={pendingCount} color="amber" href="/admin/orders?status=PENDING" />
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <HubCard href="/admin/orders" icon={Receipt} color="blue" title="All Transactions" description="Every order and its payment status, newest first." />
        <HubCard href="/admin/orders?purpose=REGISTRATION" icon={CalendarCheck} color="indigo" title="Registration Payments" description="Orders for Direct Entry, Re-Registration, and Referral Entry." />
        <HubCard href="/admin/orders?status=PAID" icon={CheckCircle2} color="green" title="Successful Payments" description="Every order that was paid in full." />
        <HubCard href="/admin/orders?status=FAILED" icon={XCircle} color="rose" title="Failed Payments" description="Orders where the payment attempt failed." />
        <HubCard href="/admin/orders?status=PENDING" icon={Hourglass} color="amber" title="Pending Payments" description="Orders created but not yet paid." />
        <HubCard href="/admin/payment-management/verification" icon={ShieldCheck} color="purple" title="Payment Verification" description="Which paid orders were gateway-verified vs. self-reported." />
        <HubCard href="/admin/payment-management/refunds" icon={RotateCw} color="teal" title="Refund Management" description="Every refund request and its outcome, across all orders." />
        <HubCard href="/admin/payment-management/gateway-settings" icon={Settings} color="pink" title="Payment Gateway Settings" description="Razorpay and UPI configuration status (read-only)." />
        <HubCard href="/admin/payment-management/daily-collection" icon={BarChart3} color="blue" title="Daily Collection Report" description="Paid orders grouped by day, last 30 days." />
        <HubCardExternal href="/api/admin/export/orders" icon={Download} color="purple" title="Transaction Export" description="Download every order as a CSV file." />
      </div>
    </div>
  );
}

function HubCard({
  href,
  icon: Icon,
  color,
  title,
  description,
}: {
  href: string;
  icon: typeof Receipt;
  color: StatColor;
  title: string;
  description: string;
}) {
  const c = STAT_COLORS[color];
  return (
    <Link
      href={href}
      className="card-hover group flex items-start gap-3 rounded-xl border border-navy-100 bg-white p-5 shadow-sm hover:border-navy-200"
    >
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${c.icon}`}>
        <Icon size={18} />
      </span>
      <div className="min-w-0 flex-1">
        <h3 className="flex items-center gap-1 text-sm font-semibold text-navy-900">
          {title}
          <ArrowRight size={14} className="text-navy-400 transition-transform group-hover:translate-x-0.5" />
        </h3>
        <p className="mt-1 text-xs text-navy-500">{description}</p>
      </div>
    </Link>
  );
}

function HubCardExternal({
  href,
  icon: Icon,
  color,
  title,
  description,
}: {
  href: string;
  icon: typeof Receipt;
  color: StatColor;
  title: string;
  description: string;
}) {
  const c = STAT_COLORS[color];
  return (
    <a
      href={href}
      className="card-hover group flex items-start gap-3 rounded-xl border border-navy-100 bg-white p-5 shadow-sm hover:border-navy-200"
    >
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${c.icon}`}>
        <Icon size={18} />
      </span>
      <div className="min-w-0 flex-1">
        <h3 className="flex items-center gap-1 text-sm font-semibold text-navy-900">
          {title}
          <ArrowRight size={14} className="text-navy-400 transition-transform group-hover:translate-x-0.5" />
        </h3>
        <p className="mt-1 text-xs text-navy-500">{description}</p>
      </div>
    </a>
  );
}
