import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import {
  Building2,
  UserCheck,
  FileText,
  Lock,
  ReceiptIndianRupee,
  Undo2,
  AlertTriangle,
  ClipboardCheck,
  Copyright,
  LifeBuoy,
} from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { StatCard } from "@/components/ui/stat-card";
import { HubCard } from "@/components/admin/hub-card";
import { runComplianceAudit, ACCOUNT_DELETION_SUBJECT } from "@/lib/compliance-audit";

export default async function ComplianceHubPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/compliance");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const [checks, openComplaints, pendingRefunds, pendingDeletions] = await Promise.all([
    runComplianceAudit(),
    prisma.supportTicket.count({ where: { type: "COMPLAINT", status: { in: ["OPEN", "IN_PROGRESS"] } } }),
    prisma.refund.count({ where: { status: "REQUESTED" } }),
    prisma.supportTicket.count({ where: { subject: ACCOUNT_DELETION_SUBJECT, status: { in: ["OPEN", "IN_PROGRESS"] } } }),
  ]);
  const passed = checks.filter((c) => c.status === "pass").length;

  return (
    <div className="w-full px-4 py-12 sm:px-6 lg:px-10">
      <h1 className="text-2xl font-semibold text-navy-900">Compliance</h1>
      <p className="mt-1 text-sm text-navy-600">Company details, legal pages, tax, privacy, and member grievances in one place.</p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={ClipboardCheck} label="Audit checks passed" value={`${passed}/${checks.length}`} color={passed === checks.length ? "green" : "amber"} href="/admin/compliance/audit" />
        <StatCard icon={AlertTriangle} label="Open complaints" value={openComplaints} color="rose" href="/admin/tickets/all?type=COMPLAINT&status=ACTIVE" />
        <StatCard icon={Undo2} label="Pending refunds" value={pendingRefunds} color="amber" href="/admin/payment-management/refunds" />
        <StatCard icon={Lock} label="Deletion requests" value={pendingDeletions} color="purple" href="/admin/compliance/privacy" />
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <HubCard href="/admin/compliance/company-profile" icon={Building2} color="blue" title="Company Profile" description="Legal name, CIN, PAN, registered address and contact." />
        <HubCard href="/admin/compliance/grievance-officer" icon={UserCheck} color="teal" title="Grievance Officer" description="The named officer shown on public pages for complaints." />
        <HubCard href="/admin/compliance/legal-documents" icon={FileText} color="indigo" title="Legal Documents" description="Terms, privacy, refund and other public policy pages." />
        <HubCard href="/admin/compliance/privacy" icon={Lock} color="purple" title="Privacy Settings" description="Account deletion requests and member data rights." />
        <HubCard href="/admin/compliance/gst-invoice" icon={ReceiptIndianRupee} color="green" title="GST & Invoice" description="GSTIN, SAC code and what prints on every invoice." />
        <HubCard href="/admin/payment-management/refunds" icon={Undo2} color="amber" title="Refund Management" description="Every refund request and its outcome." />
        <HubCard href="/admin/tickets/all?type=COMPLAINT" icon={AlertTriangle} color="rose" title="Complaint Management" description="Every complaint members have raised." />
        <HubCard href="/admin/compliance/audit" icon={ClipboardCheck} color="pink" title="Compliance Audit" description="A checklist of what's in place and what still needs action." />
        <HubCard href="/admin/compliance/copyright" icon={Copyright} color="indigo" title="Copyright Management" description="Copyright owner, footer notice and takedown contact." />
        <HubCard href="/admin/tickets" icon={LifeBuoy} color="blue" title="Customer Support" description="All member support tickets." />
      </div>
    </div>
  );
}
