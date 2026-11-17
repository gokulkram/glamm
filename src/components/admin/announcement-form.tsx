"use client";

import { useActionState } from "react";
import { createAnnouncementAction } from "@/app/actions/announcements";
import { initialAnnouncementActionState } from "@/lib/announcement-action-state";
import { Button } from "@/components/ui/button";

const AUDIENCE_OPTIONS = [
  { value: "ALL_MEMBERS", label: "All members" },
  { value: "CRICKET_TEAM_MEMBERS", label: "All cricket team members only" },
  { value: "BLOOD_DONORS", label: "All blood donors only" },
] as const;

export function AnnouncementForm() {
  const [state, formAction, pending] = useActionState(createAnnouncementAction, initialAnnouncementActionState);
  const fieldErrors = state.status === "error" ? state.fieldErrors : undefined;

  return (
    <form action={formAction} className="space-y-4">
      <div>
        <label htmlFor="image" className="block text-sm font-medium text-navy-800">
          Image
        </label>
        <input
          id="image"
          name="image"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          required
          className="mt-1 block w-full text-sm text-navy-700 file:mr-3 file:rounded-lg file:border-0 file:bg-navy-900 file:px-3 file:py-2 file:text-sm file:font-medium file:text-white hover:file:bg-navy-800"
        />
      </div>

      <div>
        <label htmlFor="caption" className="block text-sm font-medium text-navy-800">
          Caption (optional — also used as the notification message)
        </label>
        <textarea
          id="caption"
          name="caption"
          rows={2}
          maxLength={500}
          className="mt-1 w-full rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />
        <FieldError messages={fieldErrors?.caption} />
      </div>

      <div>
        <p className="block text-sm font-medium text-navy-800">Show to</p>
        <div className="mt-1.5 space-y-1.5">
          {AUDIENCE_OPTIONS.map((option, index) => (
            <label key={option.value} className="flex items-center gap-2 text-sm text-navy-700">
              <input type="radio" name="audience" value={option.value} defaultChecked={index === 0} required />
              {option.label}
            </label>
          ))}
        </div>
        <FieldError messages={fieldErrors?.audience} />
      </div>

      <div className="max-w-xs">
        <label htmlFor="days" className="block text-sm font-medium text-navy-800">
          Show for how many days
        </label>
        <input
          id="days"
          name="days"
          type="number"
          min={1}
          max={365}
          defaultValue={7}
          required
          className="mt-1 w-full rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />
        <FieldError messages={fieldErrors?.days} />
      </div>

      {state.status === "error" && !fieldErrors && <p className="text-sm text-red-600">{state.error}</p>}
      {state.status === "success" && (
        <p className="text-sm text-green-700">Posted — every member in that audience has been notified.</p>
      )}

      <Button type="submit" disabled={pending}>
        {pending ? "Posting..." : "Post announcement"}
      </Button>
    </form>
  );
}

function FieldError({ messages }: { messages?: string[] }) {
  if (!messages?.length) return null;
  return <p className="mt-1 text-xs text-red-600">{messages[0]}</p>;
}
