"use client";

import { useActionState, useRef, useState } from "react";
import { ImagePlus } from "lucide-react";
import { updateCoverPhotoAction } from "@/app/actions/profile";
import { initialProfileActionState } from "@/lib/profile-action-state";
import { compressImageUnder } from "@/lib/image-compression";

const MAX_PHOTO_BYTES = 500 * 1024; // 500KB

export function CoverPhotoEditField({ coverPhotoUrl }: { coverPhotoUrl: string | null }) {
  const [state, formAction, pending] = useActionState(updateCoverPhotoAction, initialProfileActionState);
  // No local preview: a new cover photo is only shown once an admin approves it.
  const preview: string | null = null;
  const [isCompressing, setIsCompressing] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const pickerInputRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  async function handlePick(event: React.ChangeEvent<HTMLInputElement>) {
    const selected = event.target.files?.[0] ?? null;
    event.target.value = "";
    if (!selected) return;

    let file = selected;
    if (file.size > MAX_PHOTO_BYTES) {
      setIsCompressing(true);
      try {
        file = await compressImageUnder(file, MAX_PHOTO_BYTES);
      } finally {
        setIsCompressing(false);
      }
    }

    const dataTransfer = new DataTransfer();
    dataTransfer.items.add(file);
    if (inputRef.current) inputRef.current.files = dataTransfer.files;
    formRef.current?.requestSubmit();
  }

  return (
    <div>
      <div className="relative h-28 w-full overflow-hidden rounded-xl bg-navy-100 sm:h-36">
        {preview ?? coverPhotoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview ?? coverPhotoUrl ?? undefined} alt="" className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-navy-400">
            <ImagePlus size={28} />
          </div>
        )}
        <button
          type="button"
          onClick={() => pickerInputRef.current?.click()}
          disabled={pending}
          className="absolute bottom-2 right-2 flex items-center gap-1.5 rounded-lg bg-white/90 px-3 py-1.5 text-xs font-medium text-navy-700 shadow-sm hover:bg-white disabled:opacity-60"
        >
          <ImagePlus size={14} />
          {pending ? "Uploading..." : "Change cover photo"}
        </button>
      </div>
      <p className="mt-1.5 text-xs text-navy-500">
        {isCompressing ? "Compressing photo to fit 500kb..." : "JPG, PNG, or WEBP — up to 500kb. Shown in your Chat Info panel."}
      </p>
      {state.status === "error" && <p className="mt-1 text-xs text-red-600">{state.error}</p>}
      {state.status === "success" && <p className="mt-1 text-xs text-amber-700">Cover photo sent for admin approval.</p>}

      <form ref={formRef} action={formAction}>
        <input
          ref={pickerInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handlePick}
          className="hidden"
        />
        <input ref={inputRef} type="file" name="coverPhoto" accept="image/jpeg,image/png,image/webp" className="sr-only" />
      </form>
    </div>
  );
}
