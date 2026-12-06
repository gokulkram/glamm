"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toggleSupportCategoryActive } from "@/app/actions/support";

export function CategoryToggleButton({ categoryId, isActive }: { categoryId: string; isActive: boolean }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          await toggleSupportCategoryActive(categoryId);
          router.refresh();
        })
      }
      className={`rounded-full px-2.5 py-1 text-[10px] font-medium ${
        isActive ? "bg-green-100 text-green-700 hover:bg-green-200" : "bg-navy-100 text-navy-600 hover:bg-navy-200"
      }`}
    >
      {pending ? "..." : isActive ? "Active" : "Inactive"}
    </button>
  );
}
