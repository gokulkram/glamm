import { notFound } from "next/navigation";
import Link from "next/link";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createDownloadToken } from "@/lib/download-token";
import { isRazorpayConfigured } from "@/lib/razorpay";
import { buildUpiPaymentLink, isUpiPlaceholder } from "@/lib/upi";
import { PayButton } from "@/components/payments/pay-button";
import { UpiQrPayment } from "@/components/payments/upi-qr-payment";
import { downloadStepHref } from "@/lib/pending-downloads";
import { getApplicationLevelChart } from "@/lib/level-chart";
import { LevelChartTable } from "@/components/level-chart/level-chart-table";
import { LegFormCard, type LegSlot } from "@/components/tree/leg-form-card";
import { maskName } from "@/lib/registration/mask";
import { MemberShell } from "@/components/dashboard/member-shell";
import { ChatGallerySidebar } from "@/components/dashboard/chat-gallery-sidebar";
import { getChatContacts } from "@/lib/chat";
import { OrderDetailTabs, type OrderDetailTab } from "@/components/orders/order-detail-tabs";
import { RegistrationShareCard, type ShareDetails } from "@/components/registration/registration-share-card";
import { isPlaceholderPhoto, ownerViewPhotoUrl } from "@/lib/photo-approval";
import { BackButton } from "@/components/ui/back-button";

/** Leg cards respect each leg member's "Show my photo" Level Chart setting. */
const LEG_USER_PROFILE = { profile: { select: { showPhotoInLevelChart: true } } } as const;
function legPhoto(user: { photoUrl: string | null; profile: { showPhotoInLevelChart: boolean } | null }) {
  return user.profile?.showPhotoInLevelChart === false ? null : user.photoUrl;
}
import { isAwaitingMatching } from "@/lib/tree/matching";
import { AwaitingMatchingNotice } from "@/components/level-chart/awaiting-matching-notice";

const purposeLabels: Record<string, string> = {
  REGISTRATION_DIRECT: "Direct Entry registration",
  REGISTRATION_RE: "Re-Registration",
  REGISTRATION_REFERRAL: "Referral Entry registration",
  REGISTRATION_MEMBER_CREATED: "Customer registration",
  PRODUCT_PURCHASE: "Product purchase",
};

export default async function OrderStatusPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ share?: string; registered?: string }>;
}) {
  const { id } = await params;
  const { share, registered } = await searchParams;

  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      user: true,
      entitlement: { include: { product: true } },
      invoice: true,
      registration: { select: { sponsorId: true } },
    },
  });

  if (!order) notFound();

  const session = await getServerSession(authOptions);
  const isOwner = session?.user.id === order.userId;

  // Share details: for registration orders, visible to the new member and to the member who registered them.
  const isRegistrationSponsor = !!session && order.registration?.sponsorId === session.user.id;
  // A super admin can pay any order — e.g. right after filling a Direct Entry form from the admin login.
  const isAdmin = session?.user.role === "SUPER_ADMIN";
  const canPay = isOwner || isRegistrationSponsor || isAdmin;
  const baseUrl = process.env.NEXTAUTH_URL ?? "";
  const shareDetails: ShareDetails | null =
    order.purpose.startsWith("REGISTRATION_") && (isOwner || isRegistrationSponsor)
      ? {
          name: order.user.name,
          memberId: order.user.memberId,
          mobile: order.user.mobile,
          photoUrl: order.user.photoUrl ?? "/avatars/neutral.svg",
          sharePhotoUrl: isPlaceholderPhoto(order.user.photoUrl) ? null : `${baseUrl}${order.user.photoUrl}`,
          referralLink: `${baseUrl}/register/referral?ref=${order.user.memberId}`,
          businessPlanUrl: `${baseUrl}/documents/business-plan.pdf`,
          orderStatus: order.status,
        }
      : null;

  const shareUrl = `${process.env.NEXTAUTH_URL ?? ""}/orders/${order.id}`;
  const downloadToken =
    isOwner && order.entitlement && order.entitlement.downloadsUsed < order.entitlement.maxDownloads
      ? await createDownloadToken(order.entitlement.id)
      : null;

  const isRegistrationOrder = order.purpose.startsWith("REGISTRATION_");
  // Paid registration → straight to the "download your product" step.
  // (Only the member themselves; someone paying on their behalf just sees this page refresh as paid.)
  const afterPaymentHref = isRegistrationOrder && isOwner ? downloadStepHref(order.id) : undefined;
  const showPickerAndChart = isOwner && order.status === "PAID" && isRegistrationOrder;

  // A paid Direct Entry member has no level chart until they're matched under someone.
  const awaitingMatching = showPickerAndChart && order.purpose === "REGISTRATION_DIRECT" && (await isAwaitingMatching(order.userId));

  const [levelChartRows, placement] = showPickerAndChart
    ? await Promise.all([
        awaitingMatching ? Promise.resolve(null) : getApplicationLevelChart(order.userId),
        prisma.treePlacement.findUnique({
          where: { userId: order.userId },
          include: { children: { include: { user: { include: LEG_USER_PROFILE } }, orderBy: { position: "asc" } } },
        }),
      ])
    : [null, null];

  const legSlots: LegSlot[] = [1, 2, 3].map((position) => {
    const child = placement?.children.find((c) => c.position === position);
    return child
      ? {
          position,
          filled: true,
          memberId: child.user.memberId,
          name: maskName(child.user.name),
          photoUrl: legPhoto(child.user),
          status: child.user.status,
        }
      : { position, filled: false };
  });

  const reEntryPlacement =
    isOwner && order.purpose === "REGISTRATION_RE"
      ? await prisma.reEntryPlacement.findUnique({
          where: { orderId: order.id },
          include: { children: { include: { user: { include: LEG_USER_PROFILE } }, orderBy: { position: "asc" } } },
        })
      : null;

  const reEntryLegSlots: LegSlot[] = reEntryPlacement
    ? [1, 2, 3].map((position) => {
        const child = reEntryPlacement.children.find((c) => c.position === position);
        return child
          ? {
              position,
              filled: true,
              memberId: child.user.memberId,
              name: maskName(child.user.name),
              photoUrl: legPhoto(child.user),
              status: child.user.status,
            }
          : { position, filled: false };
      })
    : [];

  // The page is shown inside the viewer's own member layout: the order owner's, or
  // the sponsoring member's when they're viewing a registration they made.
  const viewer = isOwner
    ? order.user
    : isRegistrationSponsor && session
      ? await prisma.user.findUnique({ where: { id: session.user.id } })
      : null;
  const showMemberShell = !!viewer && (viewer.role === "MEMBER" || viewer.role === "CUSTOMER");
  const isMemberAudience = showMemberShell && viewer!.role === "MEMBER";
  const teamContacts = isMemberAudience ? await getChatContacts(viewer!.id) : [];

  const productContent =
    order.status === "PAID" && isOwner ? (
      <div className="rounded-lg bg-gold-50 p-4 text-sm text-navy-700">
        {order.entitlement ? (
          downloadToken ? (
            <>
              <p className="font-medium">Product selected: {order.entitlement.product.name}</p>
              <a
                href={`/api/downloads/${downloadToken}`}
                className="mt-2 inline-block rounded-lg bg-navy-900 px-4 py-2 text-sm font-medium text-white shadow-sm transition-all hover:-translate-y-0.5 hover:bg-navy-800 hover:shadow-md"
              >
                Download now
              </a>
              <p className="mt-1 text-xs text-navy-500">
                {order.entitlement.downloadsUsed} of {order.entitlement.maxDownloads} downloads used.
              </p>
            </>
          ) : (
            <p>You&apos;ve used all {order.entitlement.maxDownloads} download(s) for this order.</p>
          )
        ) : isRegistrationOrder ? (
          <>
            <p className="font-medium">Your free product is waiting — choose and download it.</p>
            <Link
              href={downloadStepHref(order.id)}
              className="mt-2 inline-block rounded-lg bg-navy-900 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-navy-800"
            >
              Download your product
            </Link>
          </>
        ) : (
          <>
            Payment verified.{" "}
            <Link href="/products" className="underline">
              Choose your product
            </Link>{" "}
            to unlock your download.
          </>
        )}
        {order.invoice && (
          <p className="mt-2">
            <Link href={`/invoices/${order.invoice.id}`} className="underline">
              View invoice
            </Link>
          </p>
        )}
      </div>
    ) : null;

  const levelChartContent = awaitingMatching ? (
    <AwaitingMatchingNotice />
  ) : levelChartRows ? (
    <div>
      <p className="text-sm text-navy-600">
        Registration complete. Here&apos;s the 9-level introducer chain for this registration —
        level 9 is the person who just registered, level 8 is who introduced them, and so on up
        the chain.
      </p>
      <div className="mt-3">
        <LevelChartTable rows={levelChartRows} />
      </div>
    </div>
  ) : null;

  const legsContent = placement ? (
    <div>
      {legSlots.every((slot) => slot.filled) ? (
        <div className="rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm font-medium text-green-800">
          🎉 Level 1 completed — all 3 of your direct slots are filled!
        </div>
      ) : (
        <>
          <p className="text-sm text-navy-600">
            Register a new member into an open slot, or share your referral link to fill it.
          </p>
          <div className="mt-3 grid gap-4 sm:grid-cols-3">
            {legSlots.map((slot) => (
              <LegFormCard
                key={slot.position}
                slot={slot}
                registerHref={`/register/referral?ref=${order.user.memberId}`}
                shareLink={`${process.env.NEXTAUTH_URL ?? ""}/register/referral?ref=${order.user.memberId}`}
                viewerUserId={session?.user.id}
              />
            ))}
          </div>
        </>
      )}
    </div>
  ) : null;

  const reEntryLegsContent = reEntryPlacement ? (
    <div>
      <p className="text-sm text-navy-600">
        This re-registration&apos;s own position in the organization. Another existing member can
        re-enter under {order.user.memberId} by entering it when they re-register.
      </p>
      <div className="mt-3 grid gap-4 sm:grid-cols-3">
        {reEntryLegSlots.map((slot) => (
          <LegFormCard
            key={slot.position}
            slot={slot}
            registerHref="#"
            shareLink="#"
            variant="reentry"
            ownerMemberId={order.user.memberId}
          />
        ))}
      </div>
    </div>
  ) : null;

  const tabs: (OrderDetailTab | null)[] = [
    productContent && { key: "product", label: "Product", icon: "Package", content: productContent },
    levelChartContent && { key: "levelChart", label: "Level Chart", icon: "ListTree", content: levelChartContent },
    legsContent && { key: "legs", label: "Legs", icon: "GitBranch", content: legsContent },
    reEntryLegsContent && { key: "reEntryLegs", label: "Re-entry Legs", icon: "GitBranch", content: reEntryLegsContent },
  ];
  const visibleTabs = tabs.filter((t): t is OrderDetailTab => t !== null);

  const twoColumn = !!shareDetails;
  const pageBody = (
    <>
      <div className="mb-4">
        <BackButton fallbackHref={showMemberShell ? "/dashboard" : "/"} />
      </div>
      <h1 className="text-2xl font-semibold text-navy-900">Order status</h1>

      {/* Two columns on wide screens: order + payment on the left, member details on the right. */}
      {/* Columns stretch to the same height: the last block on each side grows to fill it. */}
      <div className={twoColumn ? "mt-6 grid gap-6 xl:grid-cols-2" : "mt-6"}>
      <div className={twoColumn ? "flex min-w-0 flex-col [&>*:last-child]:flex-1" : "min-w-0"}>
      <div className={`grid gap-x-10 gap-y-3 rounded-xl border border-navy-100 bg-white p-5 shadow-sm ${twoColumn ? "" : "sm:grid-cols-2"}`}>
        <Row label="Order number" value={order.orderNumber} />
        <Row label="Type" value={purposeLabels[order.purpose] ?? order.purpose} />
        <Row label="Amount" value={`₹${order.amount.toString()}`} />
        <Row label="Status" value={order.status} />
        <Row label="Member ID" value={order.user.memberId} />
      </div>

      {/* Payment comes right after the order summary, before the share details. */}
      {(order.status === "CREATED" || order.status === "PENDING") && canPay ? (
        <div className="mt-6 space-y-4 rounded-lg bg-gold-50 p-4 text-sm text-navy-700">
          <h2 className="text-base font-semibold text-navy-900">
            {isOwner ? "Complete your payment" : `Pay for ${order.user.name} (${order.user.memberId})`}
          </h2>
          {!isOwner && (
            <p className="text-xs text-navy-600">
              {isRegistrationSponsor
                ? "You registered this member, so you can pay for them here."
                : "As admin, you can take this member's payment here."}{" "}
              Their account activates as soon as the payment is done.
            </p>
          )}
          {isRazorpayConfigured() && (
            <>
              <p>Nothing has been charged yet. Pay securely to activate your account — your dashboard opens once the payment is done.</p>
              <PayButton
                orderId={order.id}
                customerName={order.user.name}
                customerEmail={order.user.email}
                successHref={afterPaymentHref}
              />
              <div className="border-t border-navy-200 pt-4 text-center text-xs text-navy-500">or pay by UPI QR code</div>
            </>
          )}
          <UpiQrPayment
            orderId={order.id}
            orderNumber={order.orderNumber}
            amountInr={order.amount.toString()}
            upiLink={buildUpiPaymentLink({ amount: order.amount.toString(), note: `Order ${order.orderNumber}` })}
            isPlaceholder={isUpiPlaceholder()}
            shareUrl={shareUrl}
            defaultMobile={order.bonusMobile ?? order.user.mobile}
            successHref={afterPaymentHref}
          />
        </div>
      ) : order.status === "CREATED" || order.status === "PENDING" ? (
        <div className="mt-6 rounded-lg bg-gold-50 p-4 text-sm text-navy-700">
          This order is awaiting payment. Log in as the account owner to pay.
        </div>
      ) : order.status === "PAID" && !isOwner ? (
        <div className="mt-6 rounded-lg bg-gold-50 p-4 text-sm text-navy-700">
          Payment verified. Log in as the account owner to choose a product and download it.
        </div>
      ) : order.status !== "PAID" ? (
        <div className="mt-6 rounded-lg bg-gold-50 p-4 text-sm text-navy-700">
          This order is {order.status.toLowerCase()}.
        </div>
      ) : null}
      </div>

      {twoColumn && (
        <div className="flex min-w-0 flex-col">
          <RegistrationShareCard details={shareDetails!} justRegistered={registered === "1"} className="mt-6 flex-1 xl:mt-0" />
          {share === "1" && (
            <div className="mt-6 rounded-lg bg-navy-50 p-4 text-sm text-navy-700">
              <p className="font-medium">Share this link with the customer to complete payment:</p>
              <p className="mt-1 break-all font-mono text-xs">{shareUrl}</p>
            </div>
          )}
        </div>
      )}
      </div>

      {!twoColumn && share === "1" && (
        <div className="mt-6 rounded-lg bg-navy-50 p-4 text-sm text-navy-700">
          <p className="font-medium">Share this link with the customer to complete payment:</p>
          <p className="mt-1 break-all font-mono text-xs">{shareUrl}</p>
        </div>
      )}

      <OrderDetailTabs tabs={visibleTabs} />

      <p className="mt-6 text-center text-sm text-navy-600">
        <Link href={`/login?callbackUrl=${encodeURIComponent(`/orders/${order.id}`)}`} className="font-medium text-navy-900 underline">
          Log in
        </Link>{" "}
        anytime to track this order from your dashboard.
      </p>
    </>
  );

  // Wider page when the member details sit in their own column.
  const maxWidth = twoColumn ? "max-w-6xl" : "max-w-3xl";
  if (!showMemberShell) {
    return <div className={`mx-auto ${maxWidth} px-4 py-16 sm:px-6`}>{pageBody}</div>;
  }

  return (
    <MemberShell
      userLabel={viewer!.name ?? viewer!.email ?? "Member"}
      photoUrl={ownerViewPhotoUrl(viewer!)}
      audience={isMemberAudience ? "member" : "customer"}
    >
      <div className="px-4 py-10 sm:px-6 lg:px-10">
        <div className={isMemberAudience ? "grid gap-8 lg:grid-cols-[1fr_280px]" : `mx-auto ${maxWidth}`}>
          <div className={isMemberAudience ? `mx-auto w-full min-w-0 ${maxWidth} lg:mx-0` : undefined}>{pageBody}</div>
          {isMemberAudience && <ChatGallerySidebar contacts={teamContacts} />}
        </div>
      </div>
    </MemberShell>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 text-sm">
      <span className="shrink-0 text-navy-500">{label}</span>
      <span className="truncate text-right font-medium text-navy-900">{value}</span>
    </div>
  );
}
