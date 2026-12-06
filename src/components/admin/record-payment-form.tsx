"use client";

import { useActionState } from "react";
import { recordMemberPaymentAction } from "@/app/actions/member-payments";
import { initialMemberPaymentActionState } from "@/lib/member-payments-action-state";
import { Button } from "@/components/ui/button";

export function RecordPaymentForm() {
  const [state, formAction, pending] = useActionState(recordMemberPaymentAction, initialMemberPaymentActionState);
  const fieldErrors = state.status === "error" ? state.fieldErrors : undefined;
  const values = state.status === "error" ? state.values : undefined;

  return (
    <form action={formAction} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
      <div>
        <label htmlFor="memberId" className="block text-sm font-medium text-navy-800">
          Member ID
        </label>
        <input
          id="memberId"
          name="memberId"
          required
          placeholder="DPH123456"
          defaultValue={values?.memberId ?? ""}
          className="mt-1 w-full rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />
        <FieldError messages={fieldErrors?.memberId} />
      </div>
      <div>
        <label htmlFor="amount" className="block text-sm font-medium text-navy-800">
          Amount (₹)
        </label>
        <input
          id="amount"
          name="amount"
          type="number"
          step="0.01"
          min="0"
          required
          defaultValue={values?.amount ?? ""}
          className="mt-1 w-full rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />
        <FieldError messages={fieldErrors?.amount} />
      </div>
      <div>
        <label htmlFor="transactionId" className="block text-sm font-medium text-navy-800">
          Transaction ID
        </label>
        <input
          id="transactionId"
          name="transactionId"
          required
          defaultValue={values?.transactionId ?? ""}
          className="mt-1 w-full rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />
        <FieldError messages={fieldErrors?.transactionId} />
      </div>
      <div>
        <label htmlFor="transactionDate" className="block text-sm font-medium text-navy-800">
          Date
        </label>
        <input
          id="transactionDate"
          name="transactionDate"
          type="date"
          required
          defaultValue={values?.transactionDate ?? ""}
          className="mt-1 w-full rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />
        <FieldError messages={fieldErrors?.transactionDate} />
      </div>
      <div>
        <label htmlFor="note" className="block text-sm font-medium text-navy-800">
          Note (optional)
        </label>
        <input
          id="note"
          name="note"
          placeholder="e.g. UPI transfer"
          defaultValue={values?.note ?? ""}
          className="mt-1 w-full rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />
      </div>

      {state.status === "error" && !fieldErrors && (
        <p className="sm:col-span-2 lg:col-span-5 text-sm text-red-600">{state.error}</p>
      )}
      {state.status === "success" && (
        <p className="sm:col-span-2 lg:col-span-5 text-sm text-green-700">Payment recorded.</p>
      )}

      <div className="sm:col-span-2 lg:col-span-5">
        <Button type="submit" disabled={pending}>
          {pending ? "Recording..." : "Record payment"}
        </Button>
      </div>
    </form>
  );
}

function FieldError({ messages }: { messages?: string[] }) {
  if (!messages?.length) return null;
  return <p className="mt-1 text-xs text-red-600">{messages[0]}</p>;
}
