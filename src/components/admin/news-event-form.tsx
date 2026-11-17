"use client";

import { useActionState } from "react";
import { initialNewsEventActionState, type NewsEventActionState } from "@/lib/news-events-action-state";
import { Button } from "@/components/ui/button";

type NewsEventAction = (prevState: NewsEventActionState, formData: FormData) => Promise<NewsEventActionState>;

export function NewsEventForm({
  action,
  defaultValues,
  submitLabel = "Publish",
}: {
  action: NewsEventAction;
  defaultValues?: {
    title: string;
    description: string;
    venue: string;
    eventDate: string;
    eventTime: string;
    isPublished: boolean;
    imageUrl: string | null;
  };
  submitLabel?: string;
}) {
  const [state, formAction, pending] = useActionState(action, initialNewsEventActionState);
  const fieldErrors = state.status === "error" ? state.fieldErrors : undefined;

  return (
    <form action={formAction} className="space-y-4">
      <div>
        <label htmlFor="title" className="block text-sm font-medium text-navy-800">
          Title
        </label>
        <input
          id="title"
          name="title"
          required
          defaultValue={defaultValues?.title ?? ""}
          className="mt-1 w-full rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />
        <FieldError messages={fieldErrors?.title} />
      </div>

      <div>
        <label htmlFor="description" className="block text-sm font-medium text-navy-800">
          Description
        </label>
        <textarea
          id="description"
          name="description"
          rows={5}
          required
          defaultValue={defaultValues?.description ?? ""}
          className="mt-1 w-full rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />
        <FieldError messages={fieldErrors?.description} />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="venue" className="block text-sm font-medium text-navy-800">
            Venue (optional)
          </label>
          <input
            id="venue"
            name="venue"
            defaultValue={defaultValues?.venue ?? ""}
            className="mt-1 w-full rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>
        <div>
          <label htmlFor="eventDate" className="block text-sm font-medium text-navy-800">
            Date (optional)
          </label>
          <input
            id="eventDate"
            name="eventDate"
            type="date"
            defaultValue={defaultValues?.eventDate ?? ""}
            className="mt-1 w-full rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>
        <div>
          <label htmlFor="eventTime" className="block text-sm font-medium text-navy-800">
            Time (optional)
          </label>
          <input
            id="eventTime"
            name="eventTime"
            placeholder="e.g. 10:00 AM"
            defaultValue={defaultValues?.eventTime ?? ""}
            className="mt-1 w-full rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>
      </div>

      <div>
        <label htmlFor="image" className="block text-sm font-medium text-navy-800">
          Image {defaultValues ? "(optional — leave blank to keep the current one)" : "(optional)"}
        </label>
        {defaultValues?.imageUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={defaultValues.imageUrl} alt="" className="mt-2 h-24 w-40 rounded-lg border border-navy-100 object-cover" />
        )}
        <input
          id="image"
          name="image"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="mt-1 block w-full text-sm text-navy-700 file:mr-3 file:rounded-lg file:border-0 file:bg-navy-900 file:px-3 file:py-2 file:text-sm file:font-medium file:text-white hover:file:bg-navy-800"
        />
      </div>

      <label className="flex items-center gap-2 text-sm text-navy-700">
        <input type="checkbox" name="isPublished" defaultChecked={defaultValues?.isPublished ?? true} />
        Published (visible on the public News &amp; Events page)
      </label>

      {state.status === "error" && !fieldErrors && <p className="text-sm text-red-600">{state.error}</p>}
      {state.status === "success" && <p className="text-sm text-green-700">Saved.</p>}

      <Button type="submit" disabled={pending}>
        {pending ? "Saving..." : submitLabel}
      </Button>
    </form>
  );
}

function FieldError({ messages }: { messages?: string[] }) {
  if (!messages?.length) return null;
  return <p className="mt-1 text-xs text-red-600">{messages[0]}</p>;
}
