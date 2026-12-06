"use client";

import { useActionState, useRef, useState } from "react";
import { Camera, Image as ImageIcon } from "lucide-react";
import { updateProfilePhoto } from "@/app/actions/profile";
import { initialProfileActionState } from "@/lib/profile-action-state";
import { compressImageUnder } from "@/lib/image-compression";

const MAX_PHOTO_BYTES = 500 * 1024; // 500KB

export function PhotoEditField({ photoUrl }: { photoUrl: string | null }) {
  const [state, formAction, pending] = useActionState(updateProfilePhoto, initialProfileActionState);
  const [preview, setPreview] = useState<string | null>(null);
  const [isCompressing, setIsCompressing] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  async function processSelected(selected: File | null) {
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
    setPreview(URL.createObjectURL(file));
    formRef.current?.requestSubmit();
  }

  function handlePick(event: React.ChangeEvent<HTMLInputElement>) {
    const selected = event.target.files?.[0] ?? null;
    event.target.value = "";
    void processSelected(selected);
  }

  return (
    <div className="flex items-center gap-4">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={preview ?? photoUrl ?? "/avatars/default-avatar.svg"}
        alt=""
        className="h-16 w-16 rounded-full border border-navy-100 object-cover"
      />
      <div>
        <p className="text-sm font-medium text-navy-800">Profile photo</p>
        <div className="mt-1.5 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => cameraInputRef.current?.click()}
            disabled={pending}
            className="flex items-center gap-1.5 rounded-lg border border-navy-200 px-3 py-1.5 text-xs font-medium text-navy-700 hover:bg-navy-50 disabled:opacity-60"
          >
            <Camera size={14} />
            Take photo
          </button>
          <button
            type="button"
            onClick={() => galleryInputRef.current?.click()}
            disabled={pending}
            className="flex items-center gap-1.5 rounded-lg border border-navy-200 px-3 py-1.5 text-xs font-medium text-navy-700 hover:bg-navy-50 disabled:opacity-60"
          >
            <ImageIcon size={14} />
            From Gallery
          </button>
        </div>
        <p className="mt-1.5 text-xs text-navy-500">
          {pending ? "Uploading..." : isCompressing ? "Compressing photo to fit 500kb..." : "JPG, PNG, or WEBP — up to 500kb."}
        </p>
        {state.status === "error" && <p className="mt-1 text-xs text-red-600">{state.error}</p>}
        {state.status === "success" && <p className="mt-1 text-xs text-green-700">Photo updated.</p>}
      </div>

      <form ref={formRef} action={formAction}>
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handlePick}
          className="hidden"
        />
        <input
          ref={galleryInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handlePick}
          className="hidden"
        />
        <input ref={inputRef} type="file" name="photo" accept="image/jpeg,image/png,image/webp" className="sr-only" />
      </form>
    </div>
  );
}
