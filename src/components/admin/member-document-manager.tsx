"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import {
  uploadMemberDocumentAction,
  setMemberDocumentStatusAction,
  deleteMemberDocumentAction,
} from "@/app/actions/admin-members";
import { Button } from "@/components/ui/button";

export function UploadDocumentForm({ userId }: { userId: string }) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function handleSubmit(formData: FormData) {
    setError(null);
    startTransition(async () => {
      const result = await uploadMemberDocumentAction(userId, formData);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      formRef.current?.reset();
      router.refresh();
    });
  }

  return (
    <form ref={formRef} action={handleSubmit} className="flex flex-wrap items-end gap-2">
      <div>
        <label htmlFor="documentType" className="block text-xs font-medium text-navy-700">
          Document type
        </label>
        <input
          id="documentType"
          name="documentType"
          required
          placeholder="e.g. Aadhaar, PAN"
          className="mt-1 w-44 rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />
      </div>
      <div>
        <label htmlFor="file" className="block text-xs font-medium text-navy-700">
          File
        </label>
        <input
          id="file"
          name="file"
          type="file"
          required
          className="mt-1 block text-sm text-navy-700 file:mr-3 file:rounded-lg file:border-0 file:bg-navy-900 file:px-3 file:py-2 file:text-sm file:font-medium file:text-white hover:file:bg-navy-800"
        />
      </div>
      <Button type="submit" disabled={pending}>
        {pending ? "Uploading..." : "Upload"}
      </Button>
      {error && <p className="w-full text-xs text-red-600">{error}</p>}
    </form>
  );
}

const STATUS_BADGE: Record<string, string> = {
  PENDING: "bg-amber-100 text-amber-700",
  VERIFIED: "bg-green-100 text-green-700",
  REJECTED: "bg-red-100 text-red-700",
};

export function DocumentRow({
  id,
  documentType,
  originalFileName,
  status,
  uploadedByName,
  createdAt,
}: {
  id: string;
  documentType: string;
  originalFileName: string;
  status: "PENDING" | "VERIFIED" | "REJECTED";
  uploadedByName: string;
  createdAt: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function setStatus(next: "PENDING" | "VERIFIED" | "REJECTED") {
    startTransition(async () => {
      await setMemberDocumentStatusAction(id, next);
      router.refresh();
    });
  }

  function handleDelete() {
    if (!confirm("Delete this document? This can't be undone.")) return;
    startTransition(async () => {
      await deleteMemberDocumentAction(id);
      router.refresh();
    });
  }

  return (
    <tr className="border-t border-navy-100">
      <td className="px-4 py-2 text-navy-900">{documentType}</td>
      <td className="px-4 py-2">
        <a href={`/api/admin/documents/${id}`} className="text-navy-700 underline">
          {originalFileName}
        </a>
      </td>
      <td className="px-4 py-2">
        <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_BADGE[status]}`}>{status}</span>
      </td>
      <td className="px-4 py-2 text-xs text-navy-500">
        {uploadedByName} · {createdAt}
      </td>
      <td className="px-4 py-2 text-right">
        <div className="flex justify-end gap-1.5">
          {status !== "VERIFIED" && (
            <button
              type="button"
              onClick={() => setStatus("VERIFIED")}
              disabled={pending}
              className="rounded-lg bg-green-600 px-2 py-1 text-xs font-medium text-white hover:bg-green-700 disabled:opacity-50"
            >
              Verify
            </button>
          )}
          {status !== "REJECTED" && (
            <button
              type="button"
              onClick={() => setStatus("REJECTED")}
              disabled={pending}
              className="rounded-lg bg-red-100 px-2 py-1 text-xs font-medium text-red-700 hover:bg-red-200 disabled:opacity-50"
            >
              Reject
            </button>
          )}
          <button
            type="button"
            onClick={handleDelete}
            disabled={pending}
            aria-label="Delete"
            className="rounded-lg p-1 text-navy-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
          >
            <Trash2 size={14} />
          </button>
        </div>
      </td>
    </tr>
  );
}
