"use client";

import { useActionState } from "react";
import { createPlanAction } from "@/app/actions/plans";
import { initialPlanActionState } from "@/lib/plan-action-state";
import { Button } from "@/components/ui/button";

export function PlanForm() {
  const [state, formAction, pending] = useActionState(createPlanAction, initialPlanActionState);
  const fieldErrors = state.status === "error" ? state.fieldErrors : undefined;

  return (
    <form action={formAction} className="space-y-4">
      <div>
        <label htmlFor="images" className="block text-sm font-medium text-navy-800">
          Plan images
        </label>
        <input
          id="images"
          name="images"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          required
          className="mt-1 block w-full text-sm text-navy-700 file:mr-3 file:rounded-lg file:border-0 file:bg-navy-900 file:px-3 file:py-2 file:text-sm file:font-medium file:text-white hover:file:bg-navy-800"
        />
        <p className="mt-1 text-xs text-navy-400">Select multiple files to upload them all at once.</p>
      </div>

      <div>
        <label htmlFor="title" className="block text-sm font-medium text-navy-800">
          Title (optional, applied to all selected images)
        </label>
        <input
          id="title"
          name="title"
          placeholder="e.g. Compensation Plan 2026"
          className="mt-1 w-full rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />
        <FieldError messages={fieldErrors?.title} />
      </div>

      {state.status === "error" && !fieldErrors && <p className="text-sm text-red-600">{state.error}</p>}
      {state.status === "success" && (
        <p className="text-sm text-green-700">Uploaded — they&apos;re now visible on Plan Downloads.</p>
      )}

      <Button type="submit" disabled={pending}>
        {pending ? "Uploading..." : "Upload plan"}
      </Button>
    </form>
  );
}

function FieldError({ messages }: { messages?: string[] }) {
  if (!messages?.length) return null;
  return <p className="mt-1 text-xs text-red-600">{messages[0]}</p>;
}
