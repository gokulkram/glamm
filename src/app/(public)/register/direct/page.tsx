import { DirectEntryForm } from "@/components/registration/direct-entry-form";
import { getRegistrationOrderAmountInr } from "@/lib/registration/order";

export default async function DirectEntryPage() {
  const amountInr = await getRegistrationOrderAmountInr();

  return (
    <div className="mx-auto max-w-md px-4 py-16 sm:px-6">
      <h1 className="text-2xl font-semibold text-navy-900">Direct Entry registration</h1>
      <p className="mt-2 text-sm text-navy-600">
        Register directly. Your account activates once your ₹{amountInr} payment is verified.
      </p>
      <div className="mt-6 rounded-xl border border-navy-100 bg-white p-6 shadow-sm">
        <DirectEntryForm amountInr={amountInr} />
      </div>
    </div>
  );
}
