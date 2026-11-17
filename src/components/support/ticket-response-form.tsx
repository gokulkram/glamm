"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { addTicketResponse } from "@/app/actions/support";
import { Button } from "@/components/ui/button";

export function TicketResponseForm({ ticketId }: { ticketId: string }) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(formData: FormData) {
    setPending(true);
    setError(null);
    const result = await addTicketResponse(ticketId, formData);
    setPending(false);
    if (!result.ok) {
      setError(result.error ?? "Could not send reply.");
      return;
    }
    formRef.current?.reset();
    router.refresh();
  }

  return (
    <form ref={formRef} action={handleSubmit} className="mt-4 space-y-2">
      <textarea
        name="message"
        rows={3}
        required
        placeholder="Write a reply..."
        className="w-full rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
      />
      {error && <p className="text-sm text-red-600">{error}</p>}
      <Button type="submit" size="sm" disabled={pending}>
        {pending ? "Sending..." : "Send reply"}
      </Button>
    </form>
  );
}
