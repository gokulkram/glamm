"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { uploadOwnDocument } from "@/app/actions/member-documents";
import { Button } from "@/components/ui/button";

const STATUS_BADGE: Record<string, string> = {
  PENDING: "bg-amber-100 text-amber-700",
  VERIFIED: "bg-green-100 text-green-700",
  REJECTED: "bg-red-100 text-red-700",
};

export type MyDocumentRow = {
  id: string;
  documentType: string;
  originalFileName: string;
  status: "PENDING" | "VERIFIED" | "REJECTED";
  createdAt: string;
};

export function MyDocuments({ documents }: { documents: MyDocumentRow[] }) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function handleSubmit(formData: FormData) {
    setError(null);
    startTransition(async () => {
      const result = await uploadOwnDocument(formData);
      if (!result.ok) {
        setError(result.error ?? "Could not upload document.");
        return;
      }
      formRef.current?.reset();
      router.refresh();
    });
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-navy-600">
        Upload a KYC document for admin verification (e.g. Aadhaar, PAN). Only you and an admin can
        see or download these.
      </p>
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

      <div className="overflow-hidden rounded-xl border border-navy-100">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
          <thead className="bg-navy-50 text-left text-navy-500">
            <tr>
              <th className="px-4 py-2 font-medium">Type</th>
              <th className="px-4 py-2 font-medium">File</th>
              <th className="px-4 py-2 font-medium">Status</th>
              <th className="px-4 py-2 font-medium">Uploaded</th>
            </tr>
          </thead>
          <tbody>
            {documents.map((d) => (
              <tr key={d.id} className="border-t border-navy-100">
                <td className="px-4 py-2 text-navy-900">{d.documentType}</td>
                <td className="px-4 py-2">
                  <a href={`/api/documents/${d.id}`} className="text-navy-700 underline">
                    {d.originalFileName}
                  </a>
                </td>
                <td className="px-4 py-2">
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_BADGE[d.status]}`}>{d.status}</span>
                </td>
                <td className="px-4 py-2 text-xs text-navy-500">{d.createdAt}</td>
              </tr>
            ))}
            {documents.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-6 text-center text-navy-500">
                  No documents uploaded yet.
                </td>
              </tr>
            )}
          </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
