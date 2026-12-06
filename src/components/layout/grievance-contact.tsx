import Link from "next/link";
import { getServerSession } from "next-auth";
import { Lock } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { getGrievanceOfficerContact } from "@/lib/settings";

export async function GrievanceContact() {
  const session = await getServerSession(authOptions).catch(() => null);

  // Grievance Officer details are shown to logged-in members only.
  if (!session) {
    return (
      <div id="grievance-officer" className="mt-8 scroll-mt-24 rounded-lg border border-navy-100 bg-navy-50 p-4 text-sm text-navy-700">
        <h2 className="flex items-center gap-1.5 font-semibold text-navy-900">
          <Lock size={14} className="text-amber-600" /> Grievance Officer
        </h2>
        <p className="mt-1 text-navy-600">
          Grievance Officer details are available only to registered members.{" "}
          <Link
            href={`/login?callbackUrl=${encodeURIComponent("/contact#grievance-officer")}`}
            className="font-semibold text-indigo-700 underline"
          >
            Log in to view them
          </Link>
          .
        </p>
      </div>
    );
  }

  const contact = await getGrievanceOfficerContact();
  const isConfigured = contact.name && (contact.email || contact.phone);

  return (
    <div id="grievance-officer" className="mt-8 scroll-mt-24 rounded-lg border border-navy-100 bg-navy-50 p-4 text-sm text-navy-700">
      <h2 className="font-semibold text-navy-900">Grievance Officer</h2>
      {isConfigured ? (
        <div className="mt-1 space-y-0.5">
          <p>{contact.name}</p>
          {contact.email && <p>Email: {contact.email}</p>}
          {contact.phone && <p>Phone: {contact.phone}</p>}
        </div>
      ) : (
        <p className="mt-1 text-navy-500">
          Not yet configured. An administrator must publish a real grievance officer&apos;s name
          and contact details here (required under Indian consumer-protection/e-commerce
          rules) before this platform accepts real customers.
        </p>
      )}
    </div>
  );
}
