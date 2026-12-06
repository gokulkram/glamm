import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { CheckCircle2, PartyPopper } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ProductDownloadStep, type StepProduct } from "@/components/products/product-download-step";
import { ChatGallerySidebar } from "@/components/dashboard/chat-gallery-sidebar";
import { getChatContacts } from "@/lib/chat";

/** Step 1 after a paid registration: download the free product (or later), then share the referral link. */
export default async function DownloadProductPage({ params }: { params: Promise<{ orderId: string }> }) {
  const { orderId } = await params;
  const session = await getServerSession(authOptions);
  if (!session) redirect(`/login?callbackUrl=${encodeURIComponent(`/dashboard/download-product/${orderId}`)}`);

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { entitlement: { include: { product: true } } },
  });
  if (!order || order.userId !== session.user.id || !order.purpose.startsWith("REGISTRATION_")) notFound();
  if (order.status !== "PAID") redirect(`/orders/${order.id}`);

  const isMember = session.user.role === "MEMBER";
  const nextHref = isMember ? "/dashboard/referrals?welcome=1" : "/dashboard";
  const nextLabel = isMember ? "Share your referral link" : "Go to my dashboard";

  const toStep = (p: { id: string; name: string; price: { toString(): string }; fileFormat: string; coverImageUrl: string | null }): StepProduct => ({
    id: p.id,
    name: p.name,
    price: p.price.toString(),
    fileFormat: p.fileFormat,
    coverImageUrl: p.coverImageUrl,
  });

  const alreadyDownloaded = !!order.entitlement && order.entitlement.downloadsUsed >= order.entitlement.maxDownloads;
  const [products, teamContacts] = await Promise.all([
    order.entitlement
      ? []
      : prisma.product.findMany({
          where: { isPublished: true },
          select: { id: true, name: true, price: true, fileFormat: true, coverImageUrl: true },
          orderBy: { createdAt: "desc" },
        }),
    isMember ? getChatContacts(session.user.id) : [],
  ]);

  return (
    <div className="w-full px-4 py-10 sm:px-6 lg:px-10">
      {/* Content on the left, Chat Gallery on the right (members only) — same layout as the dashboard. */}
      <div className={isMember ? "grid gap-8 lg:grid-cols-[minmax(0,1fr)_280px]" : "mx-auto max-w-5xl"}>
      <div className="min-w-0">
        <div className="flex items-center gap-3 rounded-2xl bg-gradient-to-r from-green-600 to-teal-600 px-6 py-5 text-white shadow-sm">
          <PartyPopper size={28} className="shrink-0" />
          <div>
            <h1 className="text-xl font-semibold">Payment complete — welcome aboard!</h1>
            <p className="text-sm text-white/85">
              Order {order.orderNumber} · Your account is active. Next: download your free product
              {isMember ? ", then share your referral link." : "."}
            </p>
          </div>
        </div>

        <ol className="mt-5 flex flex-wrap gap-2 text-xs font-medium">
          <li className="rounded-full bg-green-100 px-3 py-1 text-green-800">1. Payment ✓</li>
          <li className="rounded-full bg-navy-900 px-3 py-1 text-white">2. Download product</li>
          {isMember && <li className="rounded-full bg-navy-100 px-3 py-1 text-navy-600">3. Share referral link</li>}
        </ol>

        <h2 className="mt-6 text-lg font-semibold text-navy-900">Download your product</h2>
        <div className="mt-2">
          {alreadyDownloaded ? (
            <div className="rounded-xl border border-green-200 bg-green-50 p-5 text-sm text-green-900">
              <p className="flex items-center gap-2 font-semibold">
                <CheckCircle2 size={16} /> You&apos;ve already downloaded {order.entitlement!.product.name}.
              </p>
              <Link href={nextHref} className="mt-3 inline-block rounded-lg bg-navy-900 px-4 py-2 font-medium text-white hover:bg-navy-800">
                {nextLabel}
              </Link>
            </div>
          ) : (
            <ProductDownloadStep
              orderId={order.id}
              products={products.map(toStep)}
              chosen={order.entitlement ? toStep(order.entitlement.product) : null}
              nextHref={nextHref}
              nextLabel={nextLabel}
            />
          )}
        </div>
      </div>
      {isMember && <ChatGallerySidebar contacts={teamContacts} />}
      </div>
    </div>
  );
}
