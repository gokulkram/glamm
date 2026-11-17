import Link from "next/link";
import { prisma } from "@/lib/prisma";

export default async function ProductGalleryPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const { category } = await searchParams;

  const [products, categories] = await Promise.all([
    prisma.product.findMany({
      where: {
        isPublished: true,
        ...(category ? { category: { slug: category } } : {}),
      },
      include: { category: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.productCategory.findMany({ orderBy: { name: "asc" } }),
  ]);

  return (
    <div className="w-full px-4 py-12 sm:px-6 lg:px-10">
      <h1 className="text-2xl font-semibold text-navy-900">Digital product gallery</h1>
      <p className="mt-2 text-navy-600">Prices shown in INR (₹).</p>

      <div className="mt-6 flex flex-wrap gap-2">
        <Link
          href="/products"
          className={`rounded-full px-3 py-1 text-sm font-medium transition-all ${!category ? "bg-gradient-to-r from-navy-900 to-indigo-800 text-white shadow-sm" : "bg-navy-50 text-navy-700 hover:bg-navy-100"}`}
        >
          All
        </Link>
        {categories.map((c) => (
          <Link
            key={c.id}
            href={`/products?category=${c.slug}`}
            className={`rounded-full px-3 py-1 text-sm font-medium transition-all ${category === c.slug ? "bg-gradient-to-r from-navy-900 to-indigo-800 text-white shadow-sm" : "bg-navy-50 text-navy-700 hover:bg-navy-100"}`}
          >
            {c.name}
          </Link>
        ))}
      </div>

      {products.length === 0 ? (
        <p className="mt-10 text-navy-600">No products published in this category yet.</p>
      ) : (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
          {products.map((product) => (
            <Link
              key={product.id}
              href={`/products/${product.slug}`}
              className="card-hover group flex flex-col overflow-hidden rounded-2xl border border-navy-100 bg-white shadow-sm hover:border-gold-300"
            >
              <div className="flex h-36 items-center justify-center overflow-hidden bg-navy-50 text-navy-400">
                {product.coverImageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={product.coverImageUrl}
                    alt=""
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                ) : (
                  <span className="text-sm">No cover image</span>
                )}
              </div>
              <div className="flex flex-1 flex-col p-4">
                <span className="text-xs font-medium uppercase tracking-wide text-gold-600">
                  {product.category.name}
                </span>
                <h2 className="mt-1 font-semibold text-navy-900">{product.name}</h2>
                <p className="mt-1 line-clamp-2 text-sm text-navy-600">{product.description}</p>
                <div className="mt-3 flex items-center justify-between text-sm text-navy-700">
                  <span className="font-semibold text-navy-900">₹{product.price.toString()}</span>
                  <span className="rounded-full bg-navy-50 px-2 py-0.5 text-xs text-navy-600">{product.fileFormat}</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
