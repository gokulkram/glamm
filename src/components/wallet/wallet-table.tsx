import type { ReactNode } from "react";

export type Column<T> = {
  header: string;
  cell: (row: T) => ReactNode;
  align?: "left" | "right";
};

const STATUS_BADGE: Record<string, string> = {
  CREDITED: "bg-green-100 text-green-700",
  PAID: "bg-green-100 text-green-700",
  APPROVED: "bg-blue-100 text-blue-700",
  PROCESSING: "bg-indigo-100 text-indigo-700",
  UNDER_REVIEW: "bg-sky-100 text-sky-700",
  CANCELLED: "bg-navy-100 text-navy-600",
  PENDING: "bg-amber-100 text-amber-700",
  CREATED: "bg-amber-100 text-amber-700",
  REJECTED: "bg-rose-100 text-rose-700",
  FAILED: "bg-rose-100 text-rose-700",
  REFUNDED: "bg-purple-100 text-purple-700",
  ISSUED: "bg-green-100 text-green-700",
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_BADGE[status] ?? "bg-navy-100 text-navy-600"}`}>
      {status}
    </span>
  );
}

export function WalletTable<T>({
  rows,
  columns,
  rowKey,
  empty,
  footer,
}: {
  rows: T[];
  columns: Column<T>[];
  rowKey: (row: T) => string;
  empty: string;
  footer?: ReactNode;
}) {
  return (
    <div className="overflow-hidden rounded-2xl border border-navy-100 bg-white shadow-premium">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-navy-50 text-left text-navy-500">
            <tr>
              {columns.map((c) => (
                <th key={c.header} className={`whitespace-nowrap px-4 py-3 font-medium ${c.align === "right" ? "text-right" : ""}`}>
                  {c.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={rowKey(row)} className="border-t border-navy-100">
                {columns.map((c) => (
                  <td key={c.header} className={`px-4 py-3 text-navy-700 ${c.align === "right" ? "text-right" : ""}`}>
                    {c.cell(row)}
                  </td>
                ))}
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={columns.length} className="px-4 py-8 text-center text-navy-500">
                  {empty}
                </td>
              </tr>
            )}
          </tbody>
          {footer && rows.length > 0 && <tfoot className="border-t-2 border-navy-100 bg-navy-50/60">{footer}</tfoot>}
        </table>
      </div>
    </div>
  );
}

export const fmtDate = (d: Date) => new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
