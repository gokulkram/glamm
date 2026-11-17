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
import { OrderProductPicker } from "@/components/products/order-product-picker";
import { getApplicationLevelChart } from "@/lib/level-chart";
import { LevelChartTable } from "@/components/level-chart/level-chart-table";
import { LegFormCard, type LegSlot } from "@/components/tree/leg-form-card";
import { maskName } from "@/lib/registration/mask";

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
  searchParams: Promise<{ share?: string }>;
}) {
  const { id } = await params;
  const { share } = await searchParams;

  const order = await prisma.order.findUnique({
    where: { id },
    include: { user: true, entitlement: { include: { product: true } }, invoice: true },
  });

  if (!order) notFound();

  const session = await getServerSession(authOptions);
  const isOwner = session?.user.id === order.userId;

  const shareUrl = `${process.env.NEXTAUTH_URL ?? ""}/orders/${order.id}`;
  const downloadToken =
    isOwner && order.entitlement && order.entitlement.downloadsUsed < order.entitlement.maxDownloads
      ? await createDownloadToken(order.entitlement.id)
      : null;

  const isRegistrationOrder = order.purpose.startsWith("REGISTRATION_");
  const showPickerAndChart = isOwner && order.status === "PAID" && isRegistrationOrder;

  const [pickerProducts, levelChartRows, placement] = showPickerAndChart
    ? await Promise.all([
        order.entitlement
          ? Promise.resolve([])
          : prisma.product.findMany({
              where: { isPublished: true },
              select: { id: true, name: true, price: true, fileFormat: true, coverImageUrl: true },
              orderBy: { createdAt: "desc" },
            }),
        getApplicationLevelChart(order.userId),
        prisma.treePlacement.findUnique({
          where: { userId: order.userId },
          include: { children: { include: { user: true }, orderBy: { position: "asc" } } },
        }),
      ])
    : [[], null, null];

  const legSlots: LegSlot[] = [1, 2, 3].map((position) => {
    const child = placement?.children.find((c) => c.position === position);
    return child
      ? {
          position,
          filled: true,
          memberId: child.user.memberId,
          name: maskName(child.user.name),
          photoUrl: child.user.photoUrl,
          status: child.user.status,
        }
      : { position, filled: false };
  });

  const reEntryPlacement =
    isOwner && order.purpose === "REGISTRATION_RE"
      ? await prisma.reEntryPlacement.findUnique({
          where: { orderId: order.id },
          include: { children: { include: { user: true }, orderBy: { position: "asc" } } },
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
              photoUrl: child.user.photoUrl,
              status: child.user.status,
            }
          : { position, filled: false };
      })
    : [];

  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <h1 className="text-2xl font-semibold text-navy-900">Order status</h1>

      <div className="mx-auto mt-6 max-w-lg space-y-3 rounded-xl border border-navy-100 bg-white p-6 shadow-sm">
        <Row label="Order number" value={order.orderNumber} />
        <Row label="Type" value={purposeLabels[order.purpose] ?? order.purpose} />
        <Row label="Amount" value={`₹${order.amount.toString()}`} />
        <Row label="Status" value={order.status} />
        <Row label="Member ID" value={order.user.memberId} />
      </div>

      {share === "1" && (
        <div className="mt-6 rounded-lg bg-navy-50 p-4 text-sm text-navy-700">
          <p className="font-medium">Share this link with the customer to complete payment:</p>
          <p className="mt-1 break-all font-mono text-xs">{shareUrl}</p>
        </div>
      )}

      {(order.status === "CREATED" || order.status === "PENDING") && isOwner ? (
        <div className="mt-6 space-y-4 rounded-lg bg-gold-50 p-4 text-sm text-navy-700">
          {isRazorpayConfigured() && (
            <>
              <p>Nothing has been charged yet. Pay securely to activate your account.</p>
              <PayButton
                orderId={order.id}
                customerName={order.user.name}
                customerEmail={order.user.email}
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
            defaultMobile={order.user.mobile}
          />
        </div>
      ) : order.status === "CREATED" || order.status === "PENDING" ? (
        <div className="mt-6 rounded-lg bg-gold-50 p-4 text-sm text-navy-700">
          This order is awaiting payment. Log in as the account owner to pay.
        </div>
      ) : order.status === "PAID" && isOwner ? (
        <div className="mt-6 rounded-lg bg-gold-50 p-4 text-sm text-navy-700">
          {order.entitlement ? (
            downloadToken ? (
              <>
                <p className="font-medium">
                  Product selected: {order.entitlement.product.name}
                </p>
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
            <OrderProductPicker orderId={order.id} products={pickerProducts.map((p) => ({ ...p, price: p.price.toString() }))} />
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
      ) : order.status === "PAID" ? (
        <div className="mt-6 rounded-lg bg-gold-50 p-4 text-sm text-navy-700">
          Payment verified. Log in as the account owner to choose a product and download it.
        </div>
      ) : (
        <div className="mt-6 rounded-lg bg-gold-50 p-4 text-sm text-navy-700">
          This order is {order.status.toLowerCase()}.
        </div>
      )}

      {levelChartRows && (
        <div className="mt-10">
          <h2 className="text-lg font-semibold text-navy-900">Level Chart</h2>
          <p className="mt-1 text-sm text-navy-600">
            Registration complete. Here&apos;s the 9-level introducer chain for this registration
            — level 9 is the person who just registered, level 8 is who introduced them, and so
            on up the chain.
          </p>
          <div className="mt-3">
            <LevelChartTable rows={levelChartRows} />
          </div>
        </div>
      )}

      {placement && (
        <div className="mt-10">
          <h2 className="text-lg font-semibold text-navy-900">Your 3 legs</h2>
          {legSlots.every((slot) => slot.filled) ? (
            <div className="mt-3 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm font-medium text-green-800">
              🎉 Level 1 completed — all 3 of your direct slots are filled!
            </div>
          ) : (
            <>
              <p className="mt-1 text-sm text-navy-600">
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
      )}

      {reEntryPlacement && (
        <div className="mt-10">
          <h2 className="text-lg font-semibold text-navy-900">Your 3 new re-entry legs</h2>
          <p className="mt-1 text-sm text-navy-600">
            This re-registration&apos;s own position in the organization. Another existing member can re-enter
            under {order.user.memberId} by entering it when they re-register.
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
      )}

      <p className="mt-6 text-center text-sm text-navy-600">
        <Link href="/login" className="font-medium text-navy-900 underline">
          Log in
        </Link>{" "}
        anytime to track this order from your dashboard.
      </p>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between text-sm">
      <span className="text-navy-500">{label}</span>
      <span className="font-medium text-navy-900">{value}</span>
    </div>
  );
}
