import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { ArrowLeft } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getMemberDocuments } from "@/lib/admin/member-management";
import { UploadDocumentForm, DocumentRow } from "@/components/admin/member-document-manager";

export default async function MemberDocumentsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getServerSession(authOptions);
  if (!session) redirect(`/login?callbackUrl=/admin/members/${id}/documents`);
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const member = await prisma.user.findUnique({ where: { id }, select: { name: true, memberId: true } });
  if (!member) notFound();

  const documents = await getMemberDocuments(id);

  return (
    <div className="w-full px-4 py-12 sm:px-6 lg:px-10">
      <Link href={`/admin/members/${id}`} className="flex items-center gap-1.5 text-sm font-medium text-navy-600 hover:text-navy-900">
        <ArrowLeft size={14} />
        {member.name}
      </Link>

      <h1 className="mt-3 text-2xl font-semibold text-navy-900">Documents / KYC</h1>
      <p className="mt-1 text-sm text-navy-600">{member.memberId}</p>

      <div className="mt-6 rounded-xl border border-navy-100 bg-white p-5 shadow-sm">
        <h2 className="text-sm font-semibold text-navy-900">Upload a document</h2>
        <div className="mt-3">
          <UploadDocumentForm userId={id} />
        </div>
      </div>

      <div className="mt-6 overflow-hidden rounded-xl border border-navy-100">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
          <thead className="bg-navy-50 text-left text-navy-500">
            <tr>
              <th className="px-4 py-2 font-medium">Type</th>
              <th className="px-4 py-2 font-medium">File</th>
              <th className="px-4 py-2 font-medium">Status</th>
              <th className="px-4 py-2 font-medium">Uploaded</th>
              <th className="px-4 py-2 font-medium" />
            </tr>
          </thead>
          <tbody>
            {documents.map((doc) => (
              <DocumentRow
                key={doc.id}
                id={doc.id}
                documentType={doc.documentType}
                originalFileName={doc.originalFileName}
                status={doc.status}
                uploadedByName={doc.uploadedBy.name}
                createdAt={doc.createdAt.toLocaleDateString("en-IN")}
              />
            ))}
            {documents.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-navy-500">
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
