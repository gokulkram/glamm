import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getSettingStrings, GST_INVOICE_KEYS } from "@/lib/settings";
import { SettingField } from "@/components/admin/setting-field";
import { CompliancePage, SettingsCard } from "@/components/admin/compliance-page";

export default async function GstInvoicePage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/compliance/gst-invoice");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const [s, invoices, invoiceCount] = await Promise.all([
    getSettingStrings([...GST_INVOICE_KEYS, "tds_rate_percent"]),
    prisma.invoice.findMany({
      include: { order: { include: { user: { select: { memberId: true, name: true } } } } },
      orderBy: { issuedAt: "desc" },
      take: 20,
    }),
    prisma.invoice.count(),
  ]);

  return (
    <CompliancePage
      title="GST & Invoice"
      intro="What prints on every invoice. Company name and address come from Company Profile."
      wide
    >
      <div className="max-w-2xl">
        <SettingsCard title="Tax details">
          <SettingField settingKey="gst_gstin" label="GSTIN" defaultValue={s.gst_gstin ?? ""} placeholder="Leave blank if not GST-registered" />
          <SettingField settingKey="gst_sac_code" label="SAC / HSN code for digital products" defaultValue={s.gst_sac_code ?? ""} placeholder="e.g. 998431" />
          <SettingField settingKey="gst_rate_percent" label="GST rate included in prices (%)" defaultValue={s.gst_rate_percent ?? ""} placeholder="e.g. 18" />
          <p className="text-xs text-navy-500">
            Prices are treated as GST-inclusive. When a GSTIN and rate are set, invoices show the
            taxable value and GST split out of the total.
          </p>
        </SettingsCard>

        <SettingsCard title="TDS on member earnings">
          <SettingField settingKey="tds_rate_percent" label="TDS rate on member earnings (%)" defaultValue={s.tds_rate_percent ?? ""} placeholder="e.g. 5 — leave blank for no TDS" />
          <p className="text-xs text-navy-500">
            Shown to members in My Wallet → Wallet Reports → Tax / TDS Report, calculated on each credit.
          </p>
        </SettingsCard>

        <SettingsCard title="Invoice footer">
          <SettingField settingKey="invoice_footer_note" label="Note printed at the bottom of every invoice" defaultValue={s.invoice_footer_note ?? ""} placeholder="e.g. Subject to Chennai jurisdiction." />
        </SettingsCard>
      </div>

      <h2 className="mt-8 text-sm font-semibold uppercase tracking-wide text-navy-500">
        Recent invoices ({invoiceCount} total)
      </h2>
      <div className="mt-3 overflow-hidden rounded-xl border border-navy-100 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-navy-50 text-left text-navy-500">
              <tr>
                <th className="px-4 py-2 font-medium">Invoice</th>
                <th className="px-4 py-2 font-medium">Member</th>
                <th className="px-4 py-2 font-medium">Order</th>
                <th className="px-4 py-2 font-medium">Amount</th>
                <th className="px-4 py-2 font-medium">Issued</th>
              </tr>
            </thead>
            <tbody>
              {invoices.map((inv) => (
                <tr key={inv.id} className="border-t border-navy-100">
                  <td className="px-4 py-2">
                    <Link href={`/invoices/${inv.id}`} target="_blank" className="text-navy-900 underline">
                      {inv.invoiceNumber}
                    </Link>
                  </td>
                  <td className="px-4 py-2 text-navy-700">{inv.order.user.name} ({inv.order.user.memberId})</td>
                  <td className="px-4 py-2 text-navy-700">{inv.order.orderNumber}</td>
                  <td className="px-4 py-2 text-navy-700">₹{inv.order.amount.toString()}</td>
                  <td className="px-4 py-2 text-navy-700">{inv.issuedAt.toLocaleDateString("en-IN")}</td>
                </tr>
              ))}
              {invoices.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-navy-500">
                    No invoices issued yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </CompliancePage>
  );
}
