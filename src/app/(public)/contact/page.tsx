import Link from "next/link";
import { MapPin } from "lucide-react";
import { GrievanceContact } from "@/components/layout/grievance-contact";
import { COMPANY_NAME, COMPANY_ADDRESS } from "@/lib/company";

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-20 text-center sm:px-6">
      <h1 className="text-2xl font-semibold text-navy-900">Contact &amp; support</h1>
      <p className="mt-4 text-navy-600">
        Logged-in members and customers can raise and track a support ticket from their
        dashboard.
      </p>
      <Link
        href="/dashboard/support"
        className="mt-6 inline-block rounded-lg bg-navy-900 px-4 py-2 text-sm font-medium text-white shadow-sm transition-all hover:-translate-y-0.5 hover:bg-navy-800 hover:shadow-md"
      >
        Go to support tickets
      </Link>

      <div className="mt-8 inline-flex items-start gap-3 rounded-lg border border-navy-100 bg-navy-50 p-4 text-left text-sm text-navy-700">
        <MapPin size={18} className="mt-0.5 shrink-0 text-navy-500" />
        <div>
          <p className="font-semibold text-navy-900">{COMPANY_NAME}</p>
          <p>{COMPANY_ADDRESS}</p>
        </div>
      </div>

      <div className="mt-6 text-left">
        <GrievanceContact />
      </div>
    </div>
  );
}
