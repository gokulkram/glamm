import type { Prisma, TicketStatus } from "@prisma/client";

/**
 * Shared definitions for the complaint reports, so every page counts the same way.
 * A "complaint" is a support ticket the member tagged COMPLAINT.
 */
export const DAY_MS = 24 * 60 * 60 * 1000;
export const OVERDUE_DAYS = 30; // consumer-protection rules: resolve within one month

export const PENDING_STATUSES: TicketStatus[] = ["OPEN", "IN_PROGRESS"];
export const RESOLVED_STATUSES: TicketStatus[] = ["RESOLVED", "CLOSED"];

export type ComplaintFilter = "all" | "pending" | "resolved" | "overdue";

export function complaintWhere(filter: ComplaintFilter, now = new Date()): Prisma.SupportTicketWhereInput {
  const base: Prisma.SupportTicketWhereInput = { type: "COMPLAINT" };
  switch (filter) {
    case "pending":
      return { ...base, status: { in: PENDING_STATUSES } };
    case "resolved":
      return { ...base, status: { in: RESOLVED_STATUSES } };
    case "overdue":
      return {
        ...base,
        status: { in: PENDING_STATUSES },
        createdAt: { lt: new Date(now.getTime() - OVERDUE_DAYS * DAY_MS) },
      };
    default:
      return base;
  }
}

/** Resolution time in days, using resolvedAt (or updatedAt for rows resolved before it existed). */
export function resolutionDays(t: { status: TicketStatus; createdAt: Date; updatedAt: Date; resolvedAt: Date | null }) {
  if (!RESOLVED_STATUSES.includes(t.status)) return null;
  const end = t.resolvedAt ?? t.updatedAt;
  return Math.max(0, (end.getTime() - t.createdAt.getTime()) / DAY_MS);
}

export function formatDays(days: number | null) {
  if (days === null) return "—";
  if (days < 1) return `${Math.round(days * 24)} h`;
  return `${days.toFixed(1)} d`;
}

export function average(values: number[]) {
  return values.length ? values.reduce((a, b) => a + b, 0) / values.length : null;
}

export function median(values: number[]) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const hi = sorted[mid] ?? 0;
  return sorted.length % 2 ? hi : ((sorted[mid - 1] ?? hi) + hi) / 2;
}

export function monthKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export function monthLabel(key: string) {
  const [y = 1970, m = 1] = key.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString("en-IN", { month: "short", year: "numeric" });
}
