"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { togglePublish } from "@/app/actions/products";

export function PublishToggleButton({
  productId,
  isPublished,
}: {
  productId: string;
  isPublished: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <button
      type="button"
      className={isPublished ? "text-red-600 underline disabled:opacity-50" : "text-green-700 underline disabled:opacity-50"}
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          await togglePublish(productId);
          router.refresh();
        })
      }
    >
      {isPublished ? "Disable" : "Enable"}
    </button>
  );
}
