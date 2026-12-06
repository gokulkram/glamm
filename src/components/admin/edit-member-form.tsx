"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { updateMemberDetailsAction } from "@/app/actions/admin-members";
import { Button } from "@/components/ui/button";
import { UppercaseNameInput } from "@/components/registration/uppercase-name-input";

export function EditMemberForm({
  userId,
  defaultValues,
}: {
  userId: string;
  defaultValues: { name: string; email: string; mobile: string; city: string };
}) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [pending, startTransition] = useTransition();

  function handleSubmit(formData: FormData) {
    setError(null);
    setSuccess(false);
    startTransition(async () => {
      const result = await updateMemberDetailsAction(userId, formData);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setSuccess(true);
      router.refresh();
    });
  }

  return (
    <form ref={formRef} action={handleSubmit} className="grid gap-4 sm:grid-cols-2">
      <div>
        <label htmlFor="name" className="block text-sm font-medium text-navy-800">
          Full name
        </label>
        <UppercaseNameInput
          id="name"
          name="name"
          required
          defaultValue={defaultValues.name}
          className="mt-1 w-full rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />
      </div>
      <div>
        <label htmlFor="email" className="block text-sm font-medium text-navy-800">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          defaultValue={defaultValues.email}
          className="mt-1 w-full rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />
      </div>
      <div>
        <label htmlFor="mobile" className="block text-sm font-medium text-navy-800">
          Mobile number
        </label>
        <input
          id="mobile"
          name="mobile"
          required
          defaultValue={defaultValues.mobile}
          className="mt-1 w-full rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />
      </div>
      <div>
        <label htmlFor="city" className="block text-sm font-medium text-navy-800">
          City
        </label>
        <input
          id="city"
          name="city"
          defaultValue={defaultValues.city}
          className="mt-1 w-full rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />
      </div>

      {error && <p className="sm:col-span-2 text-sm text-red-600">{error}</p>}
      {success && <p className="sm:col-span-2 text-sm text-green-700">Saved.</p>}

      <div className="sm:col-span-2">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving..." : "Save changes"}
        </Button>
      </div>
    </form>
  );
}
