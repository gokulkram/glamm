import { notFound, redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function InvoicePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login");

  const { id } = await params;
  const invoice = await prisma.invoice.findUnique({
    where: { id },
    include: { order: { include: { user: true } } },
  });

  if (!invoice) notFound();
  if (invoice.order.userId !== session.user.id && session.user.role !== "SUPER_ADMIN") {
    redirect("/dashboard");
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6 print:py-4">
      <div className="rounded-xl border border-navy-100 bg-white p-8 shadow-sm print:border-0 print:shadow-none">
        <div className="flex items-center justify-between border-b border-navy-100 pb-4">
          <div>
            <p className="text-lg font-semibold text-navy-900">Digital Product Hub</p>
            <p className="text-sm text-navy-500">Tax invoice</p>
          </div>
          <div className="text-right text-sm text-navy-600">
            <p>{invoice.invoiceNumber}</p>
            <p>{invoice.issuedAt.toLocaleDateString("en-IN")}</p>
          </div>
        </div>

        <div className="mt-4 text-sm text-navy-700">
          <p className="font-medium text-navy-900">Billed to</p>
          <p>{invoice.order.user.name}</p>
          <p>{invoice.order.user.email}</p>
          <p>Member ID: {invoice.order.user.memberId}</p>
        </div>

        <table className="mt-6 w-full text-sm">
          <thead className="border-b border-navy-100 text-left text-navy-500">
            <tr>
              <th className="py-2">Description</th>
              <th className="py-2 text-right">Amount</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-b border-navy-100">
              <td className="py-3 text-navy-900">
                {invoice.order.purpose.replace(/_/g, " ")} — Order {invoice.order.orderNumber}
              </td>
              <td className="py-3 text-right text-navy-900">
                ₹{invoice.order.amount.toString()}
              </td>
            </tr>
          </tbody>
          <tfoot>
            <tr>
              <td className="py-3 text-right font-semibold text-navy-900">Total</td>
              <td className="py-3 text-right font-semibold text-navy-900">
                ₹{invoice.order.amount.toString()}
              </td>
            </tr>
          </tfoot>
        </table>

        <p className="mt-6 text-xs text-navy-400">
          This is a system-generated invoice for the order above. Use your browser&apos;s print
          function to save it as a PDF.
        </p>
      </div>
    </div>
  );
}
