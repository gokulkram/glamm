import { ReferralEntryForm } from "@/components/registration/referral-entry-form";
import { getRegistrationOrderAmountInr } from "@/lib/registration/order";
import { recordReferralLinkVisit } from "@/lib/registration/referral-tracking";

export default async function ReferralEntryPage({
  searchParams,
}: {
  searchParams: Promise<{ ref?: string }>;
}) {
  const params = await searchParams;
  const amountInr = await getRegistrationOrderAmountInr();
  if (params.ref) await recordReferralLinkVisit(params.ref);

  return (
    <div className="mx-auto max-w-md px-4 py-16 sm:px-6">
      <h1 className="text-2xl font-semibold text-navy-900">Referral Entry</h1>
      <p className="mt-2 text-sm text-navy-600">
        Joining through a friend&apos;s referral link or Member ID.
      </p>
      <div className="mt-6 rounded-xl border border-navy-100 bg-white p-6 shadow-sm">
        <ReferralEntryForm amountInr={amountInr} initialCode={params.ref ?? ""} />
      </div>
    </div>
  );
}
