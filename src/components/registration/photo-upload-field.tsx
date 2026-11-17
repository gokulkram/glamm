"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, Image as ImageIcon, User } from "lucide-react";
import { compressImageUnder } from "@/lib/image-compression";

const MAX_PHOTO_BYTES = 500 * 1024; // 500KB
const ACCEPTED_TYPES = "image/jpeg,image/png,image/webp";

export function PhotoUploadField({
  label = "Profile photo",
  file,
  onFileChange,
}: {
  label?: string;
  /**
   * The currently-selected file, held by the parent form (not by this
   * component) so it survives the form's key-remount after a validation
   * error — a native <input type="file"> can never be refilled
   * programmatically from arbitrary data, but it CAN be re-populated from a
   * File object the app already holds a reference to, via DataTransfer.
   */
  file: File | null;
  onFileChange: (file: File | null) => void;
}) {
  // Canonical input actually submitted with the form (name="photo"). It's
  // hidden — picking happens through the two buttons below, which each
  // forward the chosen file into this one via DataTransfer.
  const inputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [isCompressing, setIsCompressing] = useState(false);

  function applyFile(selected: File) {
    const dataTransfer = new DataTransfer();
    dataTransfer.items.add(selected);
    if (inputRef.current) inputRef.current.files = dataTransfer.files;
    setPreview(URL.createObjectURL(selected));
  }

  // Runs once per mount (including every remount after a validation error)
  // — re-attaches the remembered file to the fresh <input> so it's actually
  // part of the next form submission, not just shown as a preview.
  useEffect(() => {
    if (file) applyFile(file);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function processSelected(selected: File | null) {
    if (!selected) return;

    if (selected.size <= MAX_PHOTO_BYTES) {
      onFileChange(selected);
      applyFile(selected);
      return;
    }

    setIsCompressing(true);
    try {
      const compressed = await compressImageUnder(selected, MAX_PHOTO_BYTES);
      onFileChange(compressed);
      applyFile(compressed);
    } finally {
      setIsCompressing(false);
    }
  }

  function handlePick(event: React.ChangeEvent<HTMLInputElement>) {
    const selected = event.target.files?.[0] ?? null;
    event.target.value = ""; // reset so picking the same file again still fires onChange
    void processSelected(selected);
  }

  return (
    <div>
      <label htmlFor="photo" className="block text-sm font-medium text-navy-800">
        {label} <span className="text-red-500">*</span>
      </label>
      <div className="mt-1 flex items-center gap-3">
        <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full border border-navy-200 bg-navy-50">
          {preview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview} alt="" className="h-full w-full object-cover" />
          ) : (
            <User size={24} className="text-navy-300" />
          )}
        </div>
        <div className="flex flex-col gap-1.5">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => cameraInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-navy-900 px-3 py-2 text-sm font-medium text-white hover:bg-navy-800"
            >
              <Camera size={16} /> Take photo
            </button>
            <button
              type="button"
              onClick={() => galleryInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-navy-200 px-3 py-2 text-sm font-medium text-navy-700 hover:bg-navy-50"
            >
              <ImageIcon size={16} /> From Gallery
            </button>
          </div>
          {file && <p className="truncate text-xs text-navy-500">{file.name}</p>}
        </div>
      </div>

      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handlePick}
        className="hidden"
      />
      <input ref={galleryInputRef} type="file" accept={ACCEPTED_TYPES} onChange={handlePick} className="hidden" />
      <input ref={inputRef} id="photo" name="photo" type="file" accept={ACCEPTED_TYPES} className="hidden" />

      <p className="mt-1 text-xs text-navy-500">
        {isCompressing ? "Compressing photo to fit 500kb..." : "JPG, PNG, or WEBP — up to 500kb."}
      </p>
    </div>
  );
}
