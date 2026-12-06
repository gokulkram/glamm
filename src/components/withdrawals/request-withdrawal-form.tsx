"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { requestWithdrawal } from "@/app/actions/withdrawals";
import { Button } from "@/components/ui/button";

export function RequestWithdrawalForm() {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [pending, setPending] = useState(false);

  async function handleSubmit(formData: FormData) {
    setPending(true);
    setError(null);
    setSuccess(false);
    const result = await requestWithdrawal(formData);
    setPending(false);
    if (!result.ok) {
      setError(result.error ?? "Could not submit your request.");
      return;
    }
    formRef.current?.reset();
    setSuccess(true);
    router.refresh();
  }

  return (
    <form ref={formRef} action={handleSubmit} className="space-y-3">
      <div>
        <label className="block text-sm font-medium text-navy-800">Amount (₹)</label>
        <input
          name="amountInr"
          type="number"
          min="1"
          step="0.01"
          required
          className="mt-1 w-full rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-navy-800">Note (optional)</label>
        <textarea
          name="note"
          rows={2}
          className="mt-1 w-full rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      {success && <p className="text-sm text-green-700">Request submitted — an admin will review it.</p>}
      <Button type="submit" disabled={pending}>
        {pending ? "Submitting..." : "Request withdrawal"}
      </Button>
    </form>
  );
}
