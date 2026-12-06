"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createSupportTicket } from "@/app/actions/support";
import { Button } from "@/components/ui/button";

export function MailboxForm({ categories }: { categories: { id: string; name: string }[] }) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [pending, setPending] = useState(false);

  async function handleSubmit(formData: FormData) {
    setPending(true);
    setError(null);
    setSuccess(false);
    const result = await createSupportTicket(formData);
    setPending(false);
    if (!result.ok) {
      setError(result.error ?? "Could not send your message.");
      return;
    }
    formRef.current?.reset();
    setSuccess(true);
    router.refresh();
  }

  return (
    <form ref={formRef} action={handleSubmit} className="space-y-3">
      <div>
        <label htmlFor="subject" className="block text-sm font-medium text-navy-800">
          Subject
        </label>
        <input
          id="subject"
          name="subject"
          placeholder="What's this about?"
          required
          className="mt-1 w-full rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />
      </div>
      <div>
        <label htmlFor="message" className="block text-sm font-medium text-navy-800">
          Your feedback or concern
        </label>
        <textarea
          id="message"
          name="message"
          rows={4}
          required
          placeholder="Tell us what's on your mind..."
          className="mt-1 w-full rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />
      </div>
      <div className="flex gap-2">
        <select
          name="type"
          defaultValue="OTHER"
          className="w-1/2 rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        >
          <option value="QUERY">Query</option>
          <option value="COMPLAINT">Complaint</option>
          <option value="DISPUTE">Dispute</option>
          <option value="FEEDBACK">Feedback</option>
          <option value="OTHER">Other</option>
        </select>
        {categories.length > 0 && (
          <select
            name="categoryId"
            defaultValue=""
            className="w-1/2 rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          >
            <option value="">No category</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        )}
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      {success && <p className="text-sm text-green-700">Sent — we&apos;ll reply to your registered email address.</p>}
      <Button type="submit" disabled={pending}>
        {pending ? "Sending..." : "Send to Mailbox"}
      </Button>
    </form>
  );
}
