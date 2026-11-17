"use client";

import { useEffect } from "react";
import { X } from "lucide-react";
import { TreeExplorer } from "@/components/tree/tree-explorer";

export function TreeModal({
  focusMemberId,
  viewerUserId,
  onClose,
}: {
  focusMemberId: string;
  viewerUserId?: string;
  onClose: () => void;
}) {
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-navy-900/40 p-4"
      onClick={onClose}
      role="presentation"
    >
      <div
        className="flex max-h-[85vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-premium"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-label="Tree view"
      >
        <div className="flex items-center justify-between border-b border-navy-100 px-4 py-3">
          <p className="text-sm font-semibold text-navy-900">Tree view</p>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-full p-1.5 text-navy-500 hover:bg-navy-50 hover:text-navy-900"
          >
            <X size={18} />
          </button>
        </div>
        <div className="flex-1 overflow-auto p-4">
          <TreeExplorer viewerUserId={viewerUserId} initialFocusMemberId={focusMemberId} />
        </div>
      </div>
    </div>
  );
}
