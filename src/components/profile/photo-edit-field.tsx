"use client";

import { useActionState, useRef, useState } from "react";
import { Camera, Image as ImageIcon, Clock, XCircle } from "lucide-react";
import { updateProfilePhoto } from "@/app/actions/profile";
import { initialProfileActionState } from "@/lib/profile-action-state";
import { compressImageUnder } from "@/lib/image-compression";

const MAX_PHOTO_BYTES = 500 * 1024; // 500KB

export function PhotoEditField({
  photoUrl,
  pendingApproval = false,
  rejectionReason = null,
  name,
}: {
  photoUrl: string | null;
  /** Used for the photo's alt text. */
  name?: string;
  /** A newer upload is waiting for admin approval. */
  pendingApproval?: boolean;
  /** Why the most recent upload was rejected, if it was. */
  rejectionReason?: string | null;
}) {
  const [state, formAction, pending] = useActionState(updateProfilePhoto, initialProfileActionState);
  const [isCompressing, setIsCompressing] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  const awaiting = pendingApproval || state.status === "success";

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
    formRef.current?.requestSubmit();
  }

  function handlePick(event: React.ChangeEvent<HTMLInputElement>) {
    const selected = event.target.files?.[0] ?? null;
    event.target.value = "";
    void processSelected(selected);
  }

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
      {/* The member sees their newest upload here even before approval; other members don't. */}
      <div className="relative w-fit shrink-0 rounded-full bg-gradient-to-br from-amber-300 via-pink-500 to-indigo-600 p-1 shadow-lg">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={photoUrl ?? "/avatars/neutral.svg"}
          alt={name ? `${name}'s profile photo` : ""}
          className="h-24 w-24 rounded-full border-4 border-white bg-white object-cover sm:h-28 sm:w-28"
        />
        {pendingApproval && (
          <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-amber-500 px-2 py-0.5 text-[10px] font-bold text-white shadow">
            Pending approval
          </span>
        )}
      </div>
      {/* sm:pt-12 starts the text just below the cover banner (the avatar overlaps it by 40px), however many notice lines show. */}
      <div className="sm:pt-12">
        <p className="text-sm font-semibold text-navy-800">Profile photo</p>
        <div className="mt-1.5 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => cameraInputRef.current?.click()}
            disabled={pending}
            className="flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md disabled:opacity-60"
          >
            <Camera size={14} />
            Take photo
          </button>
          <button
            type="button"
            onClick={() => galleryInputRef.current?.click()}
            disabled={pending}
            className="flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-pink-500 to-rose-500 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md disabled:opacity-60"
          >
            <ImageIcon size={14} />
            From Gallery
          </button>
        </div>
        <p className="mt-1.5 text-xs text-navy-500">
          {pending ? "Uploading..." : isCompressing ? "Compressing photo to fit 500kb..." : "JPG, PNG, or WEBP — up to 500kb. New photos are shown after admin approval."}
        </p>
        {state.status === "error" && <p className="mt-1 text-xs text-red-600">{state.error}</p>}
        {awaiting && (
          <p className="mt-1 flex items-center gap-1 text-xs font-medium text-amber-700">
            <Clock size={12} />
            Your new photo is waiting for admin approval. Only you and the admin can see it until then.
          </p>
        )}
        {!awaiting && rejectionReason && (
          <p className="mt-1 flex items-center gap-1 text-xs font-medium text-rose-600">
            <XCircle size={12} />
            Your last photo was not approved: {rejectionReason}
          </p>
        )}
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
