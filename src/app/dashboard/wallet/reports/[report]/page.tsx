import type { ReactNode } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import {
  getWalletBalances,
  getWalletCredits,
  getWalletDebits,
  getWithdrawals,
  getGatewayPayments,
  getMemberInvoices,
  getTdsRatePercent,
  getWalletTransactions,
  inr,
  type WalletEntry,
} from "@/lib/wallet";
import { WalletPage, requireWalletUser } from "@/components/wallet/wallet-page";
import { WalletTable, StatusBadge, fmtDate, type Column } from "@/components/wallet/wallet-table";
import { WALLET_REPORTS, type WalletReportSlug } from "@/components/wallet/report-list";

export const dynamic = "force-dynamic";

const PURPOSE: Record<string, string> = {
  REGISTRATION_DIRECT: "Direct Entry registration",
  REGISTRATION_RE: "Re-Registration",
  REGISTRATION_REFERRAL: "Referral Entry registration",
  REGISTRATION_MEMBER_CREATED: "Customer registration",
  PRODUCT_PURCHASE: "Product purchase",
};

const entryColumns: Column<WalletEntry>[] = [
  { header: "Transaction ID", cell: (e) => <span className="font-mono text-xs text-navy-900">{e.ref}</span> },
  { header: "Date", cell: (e) => fmtDate(e.date) },
  { header: "Type", cell: (e) => e.type },
  { header: "Details", cell: (e) => <span className="text-xs text-navy-500">{e.note ?? "—"}</span> },
  { header: "Amount", align: "right", cell: (e) => <span className="font-semibold text-navy-900">{inr(e.amount)}</span> },
  { header: "Status", cell: (e) => <StatusBadge status={e.status} /> },
];

function TotalRow({ label, amount, span, after = 1 }: { label: string; amount: number; span: number; after?: number }) {
  return (
    <tr>
      <td colSpan={span} className="px-4 py-3 font-semibold text-navy-900">{label}</td>
      <td className="px-4 py-3 text-right font-bold text-navy-900">{inr(amount)}</td>
      {after > 0 && <td colSpan={after} />}
    </tr>
  );
}

const total = (rows: { amount: number }[]) => rows.reduce((t, r) => t + r.amount, 0);

async function renderReport(slug: WalletReportSlug, userId: string): Promise<ReactNode> {
  switch (slug) {
    case "summary": {
      const b = await getWalletBalances(userId);
      const lines: [string, number, string?][] = [
        ["Total credited (all earnings)", b.totalCredited],
        ["Total withdrawn (paid out)", b.totalWithdrawn],
        ["Total balance", b.totalBalance, "bold"],
        ["Blocked — pending withdrawal requests", b.pendingWithdrawals],
        ["Blocked — approved, awaiting payout", b.approvedWithdrawals],
        ["Available balance", b.available, "bold"],
        [`Pending earnings (${b.goldenPoints} Golden Points not yet paid)`, b.pending],
      ];
      return (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-navy-100 bg-white p-6 shadow-premium">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-navy-500">Balances</h2>
            <dl className="mt-3 space-y-2 text-sm">
              {lines.map(([label, value, bold]) => (
                <div key={label} className={`flex justify-between ${bold ? "border-t border-navy-100 pt-2 font-semibold text-navy-900" : "text-navy-700"}`}>
                  <dt>{label}</dt>
                  <dd>{inr(value)}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="rounded-2xl border border-navy-100 bg-white p-6 shadow-premium">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-navy-500">Earnings by income type</h2>
            <dl className="mt-3 space-y-2 text-sm">
              {b.creditsByType.map((c) => (
                <div key={c.type} className="flex justify-between text-navy-700">
                  <dt>{c.type}</dt>
                  <dd>{inr(c.amount)}</dd>
                </div>
              ))}
              {b.creditsByType.length === 0 && <p className="text-navy-500">No earnings yet.</p>}
            </dl>
          </div>
        </div>
      );
    }

    case "credits": {
      const rows = await getWalletCredits(userId);
      return <WalletTable rows={rows} rowKey={(r) => r.id} columns={entryColumns} empty="No credits yet." footer={<TotalRow label="Total credits" amount={total(rows)} span={4} />} />;
    }

    case "debits": {
      const rows = await getWalletDebits(userId);
      return <WalletTable rows={rows} rowKey={(r) => r.id} columns={entryColumns} empty="No debits yet. Withdrawals appear here once they are paid out." footer={<TotalRow label="Total debits" amount={total(rows)} span={4} />} />;
    }

    case "withdrawals": {
      const rows = await getWithdrawals(userId);
      return (
        <WalletTable
          rows={rows}
          rowKey={(r) => r.id}
          empty="No withdrawal requests yet."
          columns={[
            { header: "Request ID", cell: (r) => <span className="font-mono text-xs text-navy-900">WD-{r.id.slice(-8).toUpperCase()}</span> },
            { header: "Requested on", cell: (r) => fmtDate(r.createdAt) },
            { header: "Amount", align: "right", cell: (r) => <span className="font-semibold text-navy-900">{inr(Number(r.amountInr))}</span> },
            { header: "Status", cell: (r) => <StatusBadge status={r.status} /> },
            { header: "Decided on", cell: (r) => (r.decidedAt ? fmtDate(r.decidedAt) : "—") },
            { header: "Paid on", cell: (r) => (r.paidAt ? fmtDate(r.paidAt) : "—") },
            { header: "Payment ref.", cell: (r) => <span className="font-mono text-xs">{r.paymentReference ?? "—"}</span> },
            { header: "Note", cell: (r) => <span className="text-xs text-navy-500">{r.decisionNote ?? r.note ?? "—"}</span> },
          ]}
        />
      );
    }

    case "payouts": {
      const rows = (await getWalletTransactions(userId)).filter((t) => t.status === "CREDITED" || t.status === "PAID");
      return (
        <WalletTable
          rows={rows}
          rowKey={(r) => r.id}
          columns={entryColumns}
          empty="No payments received yet."
          footer={<TotalRow label="Total received" amount={total(rows)} span={4} />}
        />
      );
    }

    case "payment-gateway": {
      const rows = await getGatewayPayments(userId);
      return (
        <WalletTable
          rows={rows}
          rowKey={(r) => r.id}
          empty="No online payments yet."
          columns={[
            { header: "Payment ID", cell: (r) => <span className="font-mono text-xs text-navy-900">{r.gatewayPaymentId ?? r.gatewayOrderId}</span> },
            { header: "Date", cell: (r) => fmtDate(r.createdAt) },
            { header: "Order", cell: (r) => r.order.orderNumber },
            { header: "Purpose", cell: (r) => PURPOSE[r.order.purpose] ?? r.order.purpose },
            { header: "Gateway", cell: (r) => <span className="capitalize">{r.gateway}</span> },
            { header: "Amount", align: "right", cell: (r) => <span className="font-semibold text-navy-900">{inr(Number(r.amount))}</span> },
            { header: "Status", cell: (r) => <StatusBadge status={r.status} /> },
          ]}
        />
      );
    }

    case "tds": {
      const [rate, credits] = await Promise.all([getTdsRatePercent(), getWalletCredits(userId)]);
      if (rate === null) {
        return (
          <div className="rounded-2xl border border-navy-100 bg-white p-6 text-sm text-navy-600 shadow-premium">
            No TDS rate has been set by the company yet, so no tax deductions are shown. Once it is set, each credit will
            show its TDS here.
          </div>
        );
      }
      const rows = credits.map((c) => ({ ...c, tds: Math.round(c.amount * rate) / 100 }));
      const tdsTotal = rows.reduce((t, r) => t + r.tds, 0);
      return (
        <>
          <p className="mb-3 text-sm text-navy-600">TDS at {rate}% on each credit, as set by the company.</p>
          <WalletTable
            rows={rows}
            rowKey={(r) => r.id}
            empty="No credits yet, so no TDS."
            columns={[
              { header: "Transaction ID", cell: (r) => <span className="font-mono text-xs text-navy-900">{r.ref}</span> },
              { header: "Date", cell: (r) => fmtDate(r.date) },
              { header: "Income type", cell: (r) => r.type },
              { header: "Gross amount", align: "right", cell: (r) => inr(r.amount) },
              { header: `TDS (${rate}%)`, align: "right", cell: (r) => <span className="font-semibold text-rose-600">{inr(r.tds)}</span> },
              { header: "Net amount", align: "right", cell: (r) => <span className="font-semibold text-navy-900">{inr(r.amount - r.tds)}</span> },
            ]}
            footer={
              <tr>
                <td colSpan={3} className="px-4 py-3 font-semibold text-navy-900">Total</td>
                <td className="px-4 py-3 text-right font-semibold">{inr(total(rows))}</td>
                <td className="px-4 py-3 text-right font-bold text-rose-600">{inr(tdsTotal)}</td>
                <td className="px-4 py-3 text-right font-bold text-navy-900">{inr(total(rows) - tdsTotal)}</td>
              </tr>
            }
          />
        </>
      );
    }

    case "invoices": {
      const rows = await getMemberInvoices(userId);
      return (
        <WalletTable
          rows={rows}
          rowKey={(r) => r.id}
          empty="No invoices yet. An invoice is issued when an order is paid."
          columns={[
            {
              header: "Invoice no.",
              cell: (r) => (
                <Link href={`/invoices/${r.id}`} target="_blank" className="font-medium text-navy-900 underline">
                  {r.invoiceNumber}
                </Link>
              ),
            },
            { header: "Issued on", cell: (r) => fmtDate(r.issuedAt) },
            { header: "Order", cell: (r) => r.order.orderNumber },
            { header: "Purpose", cell: (r) => PURPOSE[r.order.purpose] ?? r.order.purpose },
            { header: "Amount", align: "right", cell: (r) => <span className="font-semibold text-navy-900">{inr(Number(r.order.amount))}</span> },
          ]}
        />
      );
    }
  }
}

export default async function WalletReportPage({ params }: { params: Promise<{ report: string }> }) {
  const { report } = await params;
  const meta = WALLET_REPORTS.find((r) => r.slug === report);
  if (!meta) notFound();

  const user = await requireWalletUser(`/dashboard/wallet/reports/${meta.slug}`);
  const content = await renderReport(meta.slug, user.id);

  return (
    <WalletPage user={user} title={meta.title} description={meta.info}>
      <Link href="/dashboard/wallet/reports" className="mb-4 flex items-center gap-1.5 text-sm font-medium text-navy-600 hover:text-navy-900">
        <ArrowLeft size={14} />
        All wallet reports
      </Link>
      {content}
    </WalletPage>
  );
}
