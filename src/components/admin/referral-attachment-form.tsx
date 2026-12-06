"use client";

import { useActionState } from "react";
import { Paperclip } from "lucide-react";
import { createReferralAttachmentAction } from "@/app/actions/referral-attachments";
import { initialReferralAttachmentActionState } from "@/lib/referral-attachment-action-state";
import { Button } from "@/components/ui/button";

export function ReferralAttachmentForm() {
  const [state, formAction, pending] = useActionState(createReferralAttachmentAction, initialReferralAttachmentActionState);
  const fieldErrors = state.status === "error" ? state.fieldErrors : undefined;

  return (
    <form action={formAction} className="space-y-4">
      <div>
        <label htmlFor="attachmentTitle" className="block text-sm font-medium text-navy-800">
          Title
        </label>
        <input
          id="attachmentTitle"
          name="title"
          required
          placeholder="e.g. Compensation Plan Summary"
          className="mt-1 w-full rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />
        <FieldError messages={fieldErrors?.title} />
      </div>

      <div>
        <label htmlFor="attachmentFile" className="block text-sm font-medium text-navy-800">
          Document
        </label>
        <input
          id="attachmentFile"
          name="file"
          type="file"
          required
          className="mt-1 block w-full text-sm text-navy-700 file:mr-3 file:rounded-lg file:border-0 file:bg-navy-900 file:px-3 file:py-2 file:text-sm file:font-medium file:text-white hover:file:bg-navy-800"
        />
      </div>

      {state.status === "error" && !fieldErrors && <p className="text-sm text-red-600">{state.error}</p>}
      {state.status === "success" && (
        <p className="text-sm text-green-700">Uploaded — members can now attach it when sharing their referral link.</p>
      )}

      <Button type="submit" disabled={pending} className="flex items-center gap-1.5">
        <Paperclip size={15} />
        {pending ? "Uploading..." : "Upload document"}
      </Button>
    </form>
  );
}

function FieldError({ messages }: { messages?: string[] }) {
  if (!messages?.length) return null;
  return <p className="mt-1 text-xs text-red-600">{messages[0]}</p>;
}
