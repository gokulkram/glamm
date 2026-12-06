import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import {
  LifeBuoy,
  AlertTriangle,
  Hourglass,
  CheckCircle2,
  HelpCircle,
  Scale,
  Tags,
  MessageSquareReply,
  MessageSquareHeart,
  Loader,
  ArrowRight,
} from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { StatCard, STAT_COLORS, type StatColor } from "@/components/ui/stat-card";

export default async function SupportManagementPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/tickets");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const since = new Date();
  since.setDate(since.getDate() - 2);

  const [totalTickets, activeCount, resolvedCount, newComplaintsCount] = await Promise.all([
    prisma.supportTicket.count(),
    prisma.supportTicket.count({ where: { status: { in: ["OPEN", "IN_PROGRESS"] } } }),
    prisma.supportTicket.count({ where: { status: "RESOLVED" } }),
    prisma.supportTicket.count({ where: { type: "COMPLAINT", status: "OPEN", createdAt: { gte: since } } }),
  ]);

  return (
    <div className="w-full px-4 py-12 sm:px-6 lg:px-10">
      <h1 className="text-2xl font-semibold text-navy-900">Support Management</h1>
      <p className="mt-1 text-sm text-navy-600">Every member ticket — complaints, queries, and disputes — in one place.</p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={LifeBuoy} label="Total tickets" value={totalTickets} color="blue" href="/admin/tickets/all" />
        <StatCard icon={Hourglass} label="Open tickets" value={activeCount} color="amber" href="/admin/tickets/all?status=ACTIVE" />
        <StatCard icon={CheckCircle2} label="Resolved tickets" value={resolvedCount} color="green" href="/admin/tickets/all?status=RESOLVED" />
        <StatCard icon={AlertTriangle} label="New complaints" value={newComplaintsCount} color="rose" href="/admin/tickets/all?type=COMPLAINT&status=OPEN&recent=true" />
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <HubCard href="/admin/tickets/all" icon={LifeBuoy} color="blue" title="Member Support Tickets" description="Every ticket raised by a member, newest first." />
        <HubCard href="/admin/tickets/all?type=COMPLAINT&status=OPEN&recent=true" icon={AlertTriangle} color="rose" title="New Complaints" description="Complaints opened in the last 2 days, not yet actioned." />
        <HubCard href="/admin/tickets/all?status=ACTIVE" icon={Hourglass} color="amber" title="Open Tickets" description="Every ticket that's still open or in progress." />
        <HubCard href="/admin/tickets/all?status=IN_PROGRESS" icon={Loader} color="blue" title="In Progress" description="Tickets an admin is currently working on." />
        <HubCard href="/admin/tickets/all?status=RESOLVED" icon={CheckCircle2} color="green" title="Resolved Tickets" description="Tickets marked resolved." />
        <HubCard href="/admin/tickets/all?type=QUERY" icon={HelpCircle} color="indigo" title="Member Queries" description="Tickets the member tagged as a general query." />
        <HubCard href="/admin/tickets/all?type=DISPUTE" icon={Scale} color="purple" title="Dispute Management" description="Tickets the member tagged as a dispute." />
        <HubCard href="/admin/tickets/all?type=FEEDBACK" icon={MessageSquareHeart} color="amber" title="Feedback" description="Feedback members have shared about the service." />
        <HubCard href="/admin/tickets/categories" icon={Tags} color="teal" title="Support Categories" description="Manage the category list members can tag their ticket with." />
        <HubCard href="/admin/tickets/admin-replies" icon={MessageSquareReply} color="pink" title="Admin Replies" description="Every reply an admin has sent, across all tickets." />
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
  icon: typeof LifeBuoy;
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
