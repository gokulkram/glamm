"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createCategory } from "@/app/actions/categories";
import { Button } from "@/components/ui/button";

export function CreateCategoryForm() {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(formData: FormData) {
    setPending(true);
    setError(null);
    const result = await createCategory(formData);
    setPending(false);
    if (!result.ok) {
      setError(result.error ?? "Could not create category.");
      return;
    }
    formRef.current?.reset();
    router.refresh();
  }

  return (
    <form ref={formRef} action={handleSubmit} className="flex flex-wrap items-end gap-2">
      <input name="name" placeholder="Category name" required className="rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20" />
      <input name="slug" placeholder="slug" required className="rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20" />
      <input name="description" placeholder="Description (optional)" className="w-56 rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20" />
      <Button type="submit" size="sm" disabled={pending}>
        {pending ? "Adding..." : "Add category"}
      </Button>
      {error && <span className="text-sm text-red-600">{error}</span>}
    </form>
  );
}
