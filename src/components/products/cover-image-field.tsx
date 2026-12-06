"use client";

import { useState } from "react";
import { ImageIcon } from "lucide-react";

export function CoverImageField({ currentImageUrl }: { currentImageUrl?: string }) {
  const [preview, setPreview] = useState<string | null>(currentImageUrl ?? null);

  function handleChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) {
      setPreview(currentImageUrl ?? null);
      return;
    }
    setPreview(URL.createObjectURL(file));
  }

  return (
    <div>
      <label htmlFor="coverImage" className="block text-sm font-medium text-navy-800">
        Cover photo (optional)
      </label>
      <div className="mt-1 flex items-center gap-3">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-navy-200 bg-navy-50">
          {preview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview} alt="" className="h-full w-full object-cover" />
          ) : (
            <ImageIcon size={22} className="text-navy-300" />
          )}
        </div>
        <input
          id="coverImage"
          name="coverImage"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleChange}
          className="block w-full text-sm text-navy-700 file:mr-3 file:rounded-lg file:border-0 file:bg-navy-900 file:px-3 file:py-2 file:text-sm file:font-medium file:text-white hover:file:bg-navy-800"
        />
      </div>
      <p className="mt-1 text-xs text-navy-500">JPG, PNG, or WEBP — up to 5MB.</p>
    </div>
  );
}
