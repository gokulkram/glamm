"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createSupportTicket } from "@/app/actions/support";
import { Button } from "@/components/ui/button";

export function NewTicketForm({
  categories,
  products = [],
}: {
  categories: { id: string; name: string }[];
  products?: { id: string; name: string }[];
}) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(formData: FormData) {
    setPending(true);
    setError(null);
    const result = await createSupportTicket(formData);
    setPending(false);
    if (!result.ok) {
      setError(result.error ?? "Could not submit ticket.");
      return;
    }
    formRef.current?.reset();
    router.refresh();
  }

  return (
    <form ref={formRef} action={handleSubmit} className="space-y-3">
      <input
        name="subject"
        placeholder="Subject"
        required
        className="w-full rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
      />
      <textarea
        name="message"
        rows={4}
        required
        placeholder="Describe your issue..."
        className="w-full rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
      />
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
      {products.length > 0 && (
        <select
          name="productId"
          defaultValue=""
          className="w-full rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        >
          <option value="">Not about a specific product</option>
          {products.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      )}
      {error &&<p className="text-sm text-red-600">{error}</p>}
      <Button type="submit" disabled={pending}>
        {pending ? "Submitting..." : "Submit ticket"}
      </Button>
    </form>
  );
}
