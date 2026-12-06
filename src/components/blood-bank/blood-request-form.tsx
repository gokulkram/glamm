"use client";

import { useActionState } from "react";
import { createBloodRequestAction } from "@/app/actions/blood-bank";
import { initialBloodBankActionState } from "@/lib/blood-bank-action-state";
import { BLOOD_GROUPS } from "@/lib/blood-groups";
import { Button } from "@/components/ui/button";

export function BloodRequestForm() {
  const [state, formAction, pending] = useActionState(createBloodRequestAction, initialBloodBankActionState);
  const fieldErrors = state.status === "error" ? state.fieldErrors : undefined;
  const values = state.status === "error" ? state.values : undefined;

  if (state.status === "success") {
    return (
      <div className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800">
        Your blood request has been posted. Donors nearby will be able to see and respond to it.
      </div>
    );
  }

  return (
    <form action={formAction} className="grid gap-4 sm:grid-cols-2">
      <div>
        <label htmlFor="bloodGroup" className="block text-sm font-medium text-navy-800">
          Blood group needed
        </label>
        <select
          id="bloodGroup"
          name="bloodGroup"
          required
          defaultValue={values?.bloodGroup ?? ""}
          className="mt-1 w-full rounded-lg border border-navy-200 bg-white px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        >
          <option value="" disabled>
            Select...
          </option>
          {BLOOD_GROUPS.map((bg) => (
            <option key={bg} value={bg}>
              {bg}
            </option>
          ))}
        </select>
        <FieldError messages={fieldErrors?.bloodGroup} />
      </div>

      <div>
        <label htmlFor="location" className="block text-sm font-medium text-navy-800">
          Location needed
        </label>
        <input
          id="location"
          name="location"
          required
          placeholder="City / hospital area"
          defaultValue={values?.location ?? ""}
          className="mt-1 w-full rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />
        <FieldError messages={fieldErrors?.location} />
      </div>

      <div className="sm:col-span-2">
        <label htmlFor="notes" className="block text-sm font-medium text-navy-800">
          Notes (optional)
        </label>
        <textarea
          id="notes"
          name="notes"
          rows={2}
          placeholder="Hospital name, urgency, contact instructions..."
          defaultValue={values?.notes ?? ""}
          className="mt-1 w-full rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />
      </div>

      {state.status === "error" && !fieldErrors && <p className="sm:col-span-2 text-sm text-red-600">{state.error}</p>}

      <div className="sm:col-span-2">
        <Button type="submit" disabled={pending}>
          {pending ? "Posting..." : "Post blood request"}
        </Button>
      </div>
    </form>
  );
}

function FieldError({ messages }: { messages?: string[] }) {
  if (!messages?.length) return null;
  return <p className="mt-1 text-xs text-red-600">{messages[0]}</p>;
}
