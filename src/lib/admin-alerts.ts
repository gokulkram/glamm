import { prisma } from "@/lib/prisma";
import { countPendingPhotoApprovals } from "@/lib/photo-approval";
import { getListA, getListB } from "@/lib/tree/matching";
import { countWaitingForPayment } from "@/lib/waiting-payment";
import { getDirectorLevelList, DIRECTOR_THRESHOLD_POINTS } from "@/lib/directors";
import {
  STAR_TIERS,
  GOLDEN_POINT_VALUE_INR,
  GOLDEN_PAYOUT_THRESHOLD_INR,
  PAYOUT_KIND,
  highestStarTier,
  getAllPointTotals,
  getJourneyResults,
} from "@/lib/benefit-achiever";

/**
 * Admin notifications: live "needs your attention" items worked out from the
 * data each time, so a count drops by itself as soon as the admin deals with
 * it. The one exception is new Director achievers — an event, not a to-do —
 * which stays "new" until the admin marks it seen (ids kept in AppSetting).
 */

export type AlertItem = { label: string; detail?: string; href?: string };

export type AdminAlert = {
  key: string;
  title: string;
  message: string;
  count: number;
  href: string;
  tone: "rose" | "amber" | "blue" | "green" | "purple";
  items: AlertItem[];
  /** Directors only: the admin can mark these as seen. */
  canMarkSeen?: boolean;
};

const SEEN_DIRECTORS_KEY = "admin_seen_director_ids";
const MAX_ITEMS = 8;

export async function getSeenDirectorIds(): Promise<string[]> {
  const row = await prisma.appSetting.findUnique({ where: { key: SEEN_DIRECTORS_KEY } });
  return Array.isArray(row?.value) ? (row.value as string[]) : [];
}

export async function markDirectorsSeen(userIds: string[]) {
  const seen = new Set([...(await getSeenDirectorIds()), ...userIds]);
  await prisma.appSetting.upsert({
    where: { key: SEEN_DIRECTORS_KEY },
    update: { value: [...seen] },
    create: { key: SEEN_DIRECTORS_KEY, value: [...seen] },
  });
}

const names = async (ids: string[]) =>
  new Map(
    (await prisma.user.findMany({ where: { id: { in: ids } }, select: { id: true, name: true, memberId: true } })).map((u) => [
      u.id,
      `${u.name} (${u.memberId})`,
    ]),
  );

async function giftAlert(): Promise<AdminAlert> {
  const [totals, journeys, payouts] = await Promise.all([
    getAllPointTotals(),
    getJourneyResults(),
    prisma.benefitPayout.findMany({ select: { userId: true, kind: true, tier: true, amountInr: true } }),
  ]);
  const given = (userId: string, kind: string, tier?: number) =>
    payouts.some((p) => p.userId === userId && p.kind === kind && (tier === undefined || p.tier === tier));

  const due: { userId: string; what: string; tab: number }[] = [];
  for (const [userId, t] of totals) {
    const reached = highestStarTier(t.silver, t.bonus);
    if (reached) {
      for (const tier of STAR_TIERS.filter((x) => x.tier <= reached.tier)) {
        if (!given(userId, PAYOUT_KIND.TIER_GIFT, tier.tier)) due.push({ userId, what: `${tier.stars} Star gift`, tab: reached.tier });
      }
    }
    if (t.golden > 0) {
      const paid = payouts.filter((p) => p.userId === userId && p.kind === PAYOUT_KIND.GOLDEN).reduce((s, p) => s + Number(p.amountInr), 0);
      const unpaid = t.golden * GOLDEN_POINT_VALUE_INR - paid;
      if (unpaid > GOLDEN_PAYOUT_THRESHOLD_INR) due.push({ userId, what: `Golden Points payment (₹${unpaid.toLocaleString("en-IN")} unpaid)`, tab: 5 });
    }
  }
  for (const j of journeys) {
    if (j.prize && !given(j.userId, PAYOUT_KIND.JOURNEY)) due.push({ userId: j.userId, what: `50-day prize: ${j.prize.prize}`, tab: 6 });
  }

  const who = await names([...new Set(due.slice(0, MAX_ITEMS).map((d) => d.userId))]);
  return {
    key: "gifts",
    title: "Gift Achievers",
    message: due.length ? `${due.length} gift(s), payment(s) or prize(s) reached but not yet given.` : "Nothing waiting to be given.",
    count: due.length,
    href: "/admin/benefit-achiever",
    tone: "purple",
    items: due.slice(0, MAX_ITEMS).map((d) => ({ label: who.get(d.userId) ?? "Member", detail: d.what, href: `/admin/benefit-achiever?tab=${d.tab}` })),
  };
}

export async function getAdminAlerts(): Promise<AdminAlert[]> {
  const [
    photos,
    listA,
    listB,
    toReview,
    toPay,
    directors,
    seenDirectors,
    openTickets,
    pendingDocs,
    pendingMembers,
    bankChecks,
    gifts,
  ] = await Promise.all([
    countPendingPhotoApprovals(),
    getListA(),
    getListB(),
    prisma.withdrawalRequest.findMany({
      where: { status: { in: ["PENDING", "UNDER_REVIEW"] } },
      include: { user: { select: { name: true, memberId: true } } },
      orderBy: { createdAt: "asc" },
    }),
    prisma.withdrawalRequest.count({ where: { status: { in: ["APPROVED", "PROCESSING"] } } }),
    getDirectorLevelList(),
    getSeenDirectorIds(),
    prisma.supportTicket.findMany({
      where: { status: "OPEN" },
      select: { id: true, subject: true, user: { select: { name: true } } },
      orderBy: { createdAt: "asc" },
    }),
    prisma.memberDocument.findMany({
      where: { status: "PENDING" },
      select: { documentType: true, user: { select: { id: true, name: true, memberId: true } } },
      orderBy: { createdAt: "asc" },
    }),
    countWaitingForPayment(),
    prisma.bankAccountDetail.findMany({
      where: { isVerified: false, user: { withdrawalRequests: { some: { status: { in: ["PENDING", "UNDER_REVIEW", "APPROVED", "PROCESSING"] } } } } },
      select: { user: { select: { name: true, memberId: true } } },
    }),
    giftAlert(),
  ]);

  const seen = new Set(seenDirectors);
  const newDirectors = directors.filter((d) => !seen.has(d.userId));
  const inr = (v: { toString(): string } | null) => `₹${Number(v ?? 0).toLocaleString("en-IN")}`;

  const alerts: AdminAlert[] = [
    {
      key: "photos",
      title: "Image Approval",
      message: photos ? `${photos} profile / cover photo(s) waiting for approval.` : "No photos waiting.",
      count: photos,
      href: "/admin/approvals",
      tone: "rose",
      items: [],
    },
    {
      key: "matching",
      title: "Matching Member",
      message: listA.length
        ? `${listA.length} Direct Entry member(s) in List A waiting to be matched · ${listB.length} open slot(s) in List B.`
        : "No Direct Entry members waiting.",
      count: listA.length,
      href: "/admin/members/matching",
      tone: "blue",
      items: listA.slice(0, MAX_ITEMS).map((a) => ({ label: `${a.name} (${a.memberId})`, detail: `Joined ${a.joinedAt.toLocaleDateString("en-IN")}` })),
    },
    gifts,
    {
      key: "withdrawals",
      title: "Withdrawal Requests",
      message:
        toReview.length || toPay
          ? `${toReview.length} request(s) to review · ${toPay} approved request(s) to pay.`
          : "No withdrawal requests waiting.",
      count: toReview.length + toPay,
      href: toReview.length ? "/admin/withdrawal-management/requests?status=PENDING" : "/admin/withdrawal-management/payment-processing",
      tone: "amber",
      items: toReview.slice(0, MAX_ITEMS).map((w) => ({
        label: `${w.user.name} (${w.user.memberId})`,
        detail: `${inr(w.amountInr)} · ${w.status === "UNDER_REVIEW" ? "under review" : "pending"} since ${w.createdAt.toLocaleDateString("en-IN")}`,
        href: `/admin/withdrawal-management/requests?status=${w.status}`,
      })),
    },
    {
      key: "directors",
      title: "Director Level List",
      message: newDirectors.length
        ? `${newDirectors.length} new member(s) reached Director level (${DIRECTOR_THRESHOLD_POINTS.toLocaleString("en-IN")} Bonus Points).`
        : `${directors.length} member(s) at Director level — no new achievers.`,
      count: newDirectors.length,
      href: "/admin/notifications#directors",
      tone: "green",
      items: newDirectors.slice(0, MAX_ITEMS).map((d) => ({
        label: `${d.name} (${d.memberId})`,
        detail: `${d.totalBonusPoints.toLocaleString("en-IN")} Bonus Points`,
        href: `/admin/members/${d.userId}`,
      })),
      canMarkSeen: newDirectors.length > 0,
    },
    {
      key: "tickets",
      title: "Support Tickets",
      message: openTickets.length ? `${openTickets.length} open ticket(s) with no reply yet.` : "No open tickets.",
      count: openTickets.length,
      href: "/admin/tickets",
      tone: "rose",
      items: openTickets.slice(0, MAX_ITEMS).map((t) => ({ label: t.subject, detail: t.user.name, href: `/admin/tickets/${t.id}` })),
    },
    {
      key: "documents",
      title: "KYC Documents",
      message: pendingDocs.length ? `${pendingDocs.length} uploaded document(s) waiting for verification.` : "No documents waiting.",
      count: pendingDocs.length,
      href: pendingDocs[0] ? `/admin/members/${pendingDocs[0].user.id}/documents` : "/admin/members",
      tone: "blue",
      items: pendingDocs.slice(0, MAX_ITEMS).map((d) => ({
        label: `${d.user.name} (${d.user.memberId})`,
        detail: d.documentType,
        href: `/admin/members/${d.user.id}/documents`,
      })),
    },
    {
      key: "bank",
      title: "Bank Account Verification",
      message: bankChecks.length
        ? `${bankChecks.length} member(s) with a withdrawal in progress have an unverified bank account.`
        : "No bank accounts waiting.",
      count: bankChecks.length,
      href: "/admin/withdrawal-management/bank-verification",
      tone: "amber",
      items: bankChecks.slice(0, MAX_ITEMS).map((b) => ({ label: `${b.user.name} (${b.user.memberId})` })),
    },
    {
      key: "registrations",
      title: "Pending Payment",
      message: pendingMembers
        ? `${pendingMembers} registration(s) not complete — payment not yet received.`
        : "No registrations waiting for payment.",
      count: pendingMembers,
      href: "/admin/waiting-payment",
      tone: "amber",
      items: [],
    },
  ];
  return alerts;
}

// Cheap repeat calls (the header bell polls): reuse the last result for a short while.
let cache: { at: number; alerts: AdminAlert[] } | null = null;
const CACHE_MS = 30_000;

export async function getAdminAlertsCached(force = false): Promise<AdminAlert[]> {
  if (!force && cache && Date.now() - cache.at < CACHE_MS) return cache.alerts;
  const alerts = await getAdminAlerts();
  cache = { at: Date.now(), alerts };
  return alerts;
}

export function clearAdminAlertsCache() {
  cache = null;
}
