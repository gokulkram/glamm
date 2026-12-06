"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/registration/field-error";
import { CoverImageField } from "@/components/products/cover-image-field";
import { initialProductActionState, type ProductActionState } from "@/lib/products/types";

type Category = { id: string; name: string };

export function ProductForm({
  mode,
  categories,
  action,
  defaultValues,
}: {
  mode: "create" | "edit";
  categories: Category[];
  action: (state: ProductActionState, formData: FormData) => Promise<ProductActionState>;
  defaultValues?: {
    name: string;
    slug: string;
    categoryId: string;
    description: string;
    price: string;
    fileFormat: string;
    coverImageUrl: string;
    previewUrl: string;
    isPublished: boolean;
  };
}) {
  const [state, formAction, pending] = useActionState(action, initialProductActionState);
  const fieldErrors = state.status === "error" ? state.fieldErrors : undefined;

  return (
    <form action={formAction} className="space-y-4">
      <div>
        <label htmlFor="name" className="block text-sm font-medium text-navy-800">Product name</label>
        <input id="name" name="name" required defaultValue={defaultValues?.name} className="mt-1 w-full rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20" />
        <FieldError messages={fieldErrors?.name} />
      </div>

      <div>
        <label htmlFor="slug" className="block text-sm font-medium text-navy-800">Slug (URL)</label>
        <input id="slug" name="slug" required defaultValue={defaultValues?.slug} placeholder="e.g. tally-basics-ebook" className="mt-1 w-full rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20" />
        <FieldError messages={fieldErrors?.slug} />
      </div>

      <div>
        <label htmlFor="categoryId" className="block text-sm font-medium text-navy-800">Category</label>
        <select id="categoryId" name="categoryId" required defaultValue={defaultValues?.categoryId} className="mt-1 w-full rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20">
          <option value="">Choose a category</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
        <FieldError messages={fieldErrors?.categoryId} />
      </div>

      <div>
        <label htmlFor="description" className="block text-sm font-medium text-navy-800">Description</label>
        <textarea id="description" name="description" required rows={4} defaultValue={defaultValues?.description} className="mt-1 w-full rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20" />
        <FieldError messages={fieldErrors?.description} />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="price" className="block text-sm font-medium text-navy-800">Price (₹)</label>
          <input id="price" name="price" type="number" step="0.01" min="0" required defaultValue={defaultValues?.price} className="mt-1 w-full rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20" />
          <FieldError messages={fieldErrors?.price} />
        </div>
        <div>
          <label htmlFor="fileFormat" className="block text-sm font-medium text-navy-800">File format</label>
          <input id="fileFormat" name="fileFormat" placeholder="PDF" required defaultValue={defaultValues?.fileFormat} className="mt-1 w-full rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20" />
          <FieldError messages={fieldErrors?.fileFormat} />
        </div>
      </div>

      <CoverImageField currentImageUrl={defaultValues?.coverImageUrl || undefined} />

      <div>
        <label htmlFor="previewUrl" className="block text-sm font-medium text-navy-800">Preview URL (optional)</label>
        <input id="previewUrl" name="previewUrl" defaultValue={defaultValues?.previewUrl} placeholder="https://..." className="mt-1 w-full rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20" />
        <FieldError messages={fieldErrors?.previewUrl} />
      </div>

      <div>
        <label htmlFor="file" className="block text-sm font-medium text-navy-800">
          Digital product file (stored privately){mode === "edit" && " — leave blank to keep the current file"}
        </label>
        <input
          id="file"
          name="file"
          type="file"
          required={mode === "create"}
          className="mt-1 w-full rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />
      </div>

      <label className="flex items-center gap-2 text-sm text-navy-700">
        <input
          type="checkbox"
          name="isPublished"
          defaultChecked={defaultValues?.isPublished}
        />
        <span>Enabled (visible in the customer product gallery)</span>
      </label>

      {state.status === "error" && !fieldErrors && (
        <p className="text-sm text-red-600">{state.error}</p>
      )}

      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "Saving..." : mode === "create" ? "Create product" : "Save changes"}
      </Button>
    </form>
  );
}
