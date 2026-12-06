import Link from "next/link";
import { notFound } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Button } from "@/components/ui/button";
import { SelectProductButton } from "@/components/products/select-product-button";

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await prisma.product.findUnique({
    where: { slug },
    include: { category: true },
  });

  if (!product || !product.isPublished) notFound();

  const session = await getServerSession(authOptions);
  const eligibleOrder = session
    ? await prisma.order.findFirst({
        where: { userId: session.user.id, status: "PAID", entitlement: null },
        orderBy: { createdAt: "asc" },
      })
    : null;

  return (
    <div className="w-full px-4 py-12 sm:px-6 lg:px-10">
      <Link href="/products" className="text-sm text-navy-600 underline">
        ← Back to products
      </Link>

      <div className="mt-4 grid gap-8 sm:grid-cols-2">
        <div className="flex h-56 items-center justify-center rounded-xl bg-navy-50 text-navy-400">
          {product.coverImageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={product.coverImageUrl} alt="" className="h-full w-full rounded-xl object-cover" />
          ) : (
            <span>No cover image</span>
          )}
        </div>

        <div>
          <span className="text-xs font-medium uppercase tracking-wide text-gold-600">
            {product.category.name}
          </span>
          <h1 className="mt-1 text-2xl font-semibold text-navy-900">{product.name}</h1>
          <p className="mt-3 text-navy-600">{product.description}</p>

          <dl className="mt-4 space-y-1 text-sm text-navy-700">
            <div className="flex justify-between"><dt>Price</dt><dd className="font-semibold">₹{product.price.toString()}</dd></div>
            <div className="flex justify-between"><dt>Format</dt><dd>{product.fileFormat}</dd></div>
            <div className="flex justify-between"><dt>File size</dt><dd>{(product.fileSizeBytes / (1024 * 1024)).toFixed(2)} MB</dd></div>
          </dl>

          {product.previewUrl && (
            <a href={product.previewUrl} target="_blank" rel="noreferrer" className="mt-3 inline-block text-sm text-navy-700 underline">
              View preview
            </a>
          )}

          <div className="mt-6">
            {!session ? (
              <Link href="/register/direct">
                <Button className="w-full">Register to purchase</Button>
              </Link>
            ) : eligibleOrder ? (
              <SelectProductButton orderId={eligibleOrder.id} productId={product.id} />
            ) : (
              <div className="rounded-lg bg-navy-50 p-4 text-sm text-navy-600">
                You don&apos;t have a paid order available for a product choice yet.{" "}
                <Link href="/dashboard/register/re-registration" className="underline">
                  Place a new order
                </Link>{" "}
                once you have one, or check your{" "}
                <Link href="/dashboard" className="underline">dashboard</Link> for pending orders.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
