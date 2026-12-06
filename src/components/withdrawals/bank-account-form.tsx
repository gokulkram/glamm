"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { saveBankAccountDetail } from "@/app/actions/withdrawals";
import { Button } from "@/components/ui/button";

export function BankAccountForm({
  initial,
}: {
  initial: { accountHolder: string; accountNumber: string; ifscCode: string; bankName: string } | null;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [pending, setPending] = useState(false);

  async function handleSubmit(formData: FormData) {
    setPending(true);
    setError(null);
    setSuccess(false);
    const result = await saveBankAccountDetail(formData);
    setPending(false);
    if (!result.ok) {
      setError(result.error ?? "Could not save bank details.");
      return;
    }
    setSuccess(true);
    router.refresh();
  }

  return (
    <form action={handleSubmit} className="space-y-3">
      <div>
        <label className="block text-sm font-medium text-navy-800">Account holder name</label>
        <input
          name="accountHolder"
          defaultValue={initial?.accountHolder}
          required
          className="mt-1 w-full rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-navy-800">Account number</label>
        <input
          name="accountNumber"
          defaultValue={initial?.accountNumber}
          required
          className="mt-1 w-full rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-navy-800">IFSC code</label>
        <input
          name="ifscCode"
          defaultValue={initial?.ifscCode}
          required
          className="mt-1 w-full rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-navy-800">Bank name</label>
        <input
          name="bankName"
          defaultValue={initial?.bankName}
          required
          className="mt-1 w-full rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      {success && <p className="text-sm text-green-700">Saved. Changing these details will require re-verification by an admin.</p>}
      <Button type="submit" disabled={pending}>
        {pending ? "Saving..." : "Save bank details"}
      </Button>
    </form>
  );
}
