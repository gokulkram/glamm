import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { ExternalLink } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { CompliancePage } from "@/components/admin/compliance-page";

const DOCUMENTS = [
  { title: "Terms & Conditions", href: "/terms", file: "src/app/(public)/terms/page.tsx", purpose: "Rules for using the site and buying products." },
  { title: "Privacy Policy", href: "/privacy", file: "src/app/(public)/privacy/page.tsx", purpose: "What personal data is collected and how it is used." },
  { title: "Refund & Cancellation Policy", href: "/refund-policy", file: "src/app/(public)/refund-policy/page.tsx", purpose: "When and how members can get a refund." },
  { title: "Contact & Grievance", href: "/contact", file: "src/app/(public)/contact/page.tsx", purpose: "Company contact and grievance officer details." },
  { title: "About", href: "/about", file: "src/app/(public)/about/page.tsx", purpose: "Who runs the business." },
  { title: "Help / FAQ", href: "/help", file: "src/app/(public)/help/page.tsx", purpose: "Common member questions." },
];

export default async function LegalDocumentsPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/compliance/legal-documents");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  return (
    <CompliancePage
      title="Legal Documents"
      intro="The public policy pages members see. Each is linked from the site footer."
      wide
    >
      <div className="mt-6 overflow-hidden rounded-xl border border-navy-100 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-navy-50 text-left text-navy-500">
              <tr>
                <th className="px-4 py-2 font-medium">Document</th>
                <th className="px-4 py-2 font-medium">Purpose</th>
                <th className="px-4 py-2 font-medium">Source file</th>
                <th className="px-4 py-2 font-medium" />
              </tr>
            </thead>
            <tbody>
              {DOCUMENTS.map((doc) => (
                <tr key={doc.href} className="border-t border-navy-100">
                  <td className="px-4 py-3 font-medium text-navy-900">{doc.title}</td>
                  <td className="px-4 py-3 text-navy-700">{doc.purpose}</td>
                  <td className="px-4 py-3 font-mono text-xs text-navy-500">{doc.file}</td>
                  <td className="px-4 py-3 text-right">
                    <Link href={doc.href} target="_blank" className="inline-flex items-center gap-1 font-medium text-indigo-600 hover:underline">
                      View <ExternalLink size={13} />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <p className="mt-4 text-xs text-navy-500">
        The wording of these pages lives in the source files listed above. Have the text reviewed by
        a lawyer before going live.
      </p>
    </CompliancePage>
  );
}
