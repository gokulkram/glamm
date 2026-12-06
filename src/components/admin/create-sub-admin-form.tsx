"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createSubAdmin } from "@/app/actions/security-admin";
import { Button } from "@/components/ui/button";

export function CreateSubAdminForm() {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(formData: FormData) {
    setPending(true);
    setError(null);
    setSuccess(null);
    const result = await createSubAdmin(formData);
    setPending(false);
    if (!result.ok) {
      setError(result.error ?? "Could not create sub admin.");
      return;
    }
    formRef.current?.reset();
    setSuccess(`Sub admin created — Member ID ${result.memberId}.`);
    router.refresh();
  }

  return (
    <form ref={formRef} action={handleSubmit} className="space-y-3">
      <div>
        <label className="block text-sm font-medium text-navy-800">Name</label>
        <input
          name="name"
          required
          className="mt-1 w-full rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-navy-800">Email</label>
        <input
          name="email"
          type="email"
          required
          className="mt-1 w-full rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-navy-800">Mobile number</label>
        <input
          name="mobile"
          required
          className="mt-1 w-full rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-navy-800">Temporary password</label>
        <input
          name="password"
          type="password"
          required
          minLength={8}
          className="mt-1 w-full rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      {success && <p className="text-sm text-green-700">{success}</p>}
      <Button type="submit" disabled={pending}>
        {pending ? "Creating..." : "Create sub admin"}
      </Button>
    </form>
  );
}
