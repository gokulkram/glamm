import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { DeletionRequestForm } from "@/components/privacy/deletion-request-form";

export default async function MyPrivacyPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/dashboard/privacy");

  return (
    <div className="w-full px-4 py-12 sm:px-6 lg:px-10">
      <h1 className="text-2xl font-semibold text-navy-900">Privacy &amp; your data</h1>

      <div className="mt-6 rounded-xl border border-navy-100 bg-white p-6 shadow-sm">
        <h2 className="text-sm font-semibold text-navy-900">Export your data</h2>
        <p className="mt-1 text-sm text-navy-600">
          Download a copy of the personal data this account holds: profile, registrations,
          orders, downloads, points ledger entries, support tickets, and referral records.
        </p>
        <a
          href="/api/account/export"
          className="mt-3 inline-block rounded-lg bg-navy-900 px-4 py-2 text-sm font-medium text-white shadow-sm transition-all hover:-translate-y-0.5 hover:bg-navy-800 hover:shadow-md"
        >
          Download my data (JSON)
        </a>
      </div>

      <div className="mt-6 rounded-xl border border-navy-100 bg-white p-6 shadow-sm">
        <h2 className="text-sm font-semibold text-navy-900">Delete your account</h2>
        <p className="mt-1 text-sm text-navy-600">
          This submits a request for an administrator to review. Order, payment, and invoice
          records are generally retained for accounting and legal purposes even after a
          deletion request is approved; what can be removed or anonymized will be handled
          according to the (pending) Privacy Policy.
        </p>
        <div className="mt-3">
          <DeletionRequestForm />
        </div>
      </div>
    </div>
  );
}
