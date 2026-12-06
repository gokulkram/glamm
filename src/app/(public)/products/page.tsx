import Link from "next/link";
import { BookOpen, ImageOff, IndianRupee } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { PageHero, PageSection, delay } from "@/components/layout/page-hero";

const CARD_TINTS = [
  "from-indigo-100 to-violet-100",
  "from-pink-100 to-rose-100",
  "from-amber-100 to-orange-100",
  "from-teal-100 to-emerald-100",
  "from-sky-100 to-cyan-100",
];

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

  const chip = (active: boolean) =>
    `rounded-full px-4 py-2 text-sm font-semibold transition-all ${
      active
        ? "bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white shadow-md"
        : "bg-white text-navy-700 shadow-sm ring-1 ring-navy-100 hover:-translate-y-0.5 hover:text-violet-700 hover:ring-violet-200"
    }`;

  return (
    <>
      <PageHero
        theme="violet"
        eyebrow="Products"
        icon={BookOpen}
        title="Digital product"
        highlight="gallery"
        subtitle={<p>E-books, guides, templates and digital tools. Prices shown in INR (₹).</p>}
        image="/facilities/products.svg"
        imageAlt="E-books, templates and a tablet"
        stats={[
          { value: String(products.length), label: category ? "In this category" : "Products" },
          { value: String(categories.length), label: "Categories" },
        ]}
      />

      <PageSection>
        <div className="reveal flex flex-wrap justify-center gap-2">
          <Link href="/products" className={chip(!category)}>
            All
          </Link>
          {categories.map((c) => (
            <Link key={c.id} href={`/products?category=${c.slug}`} className={chip(category === c.slug)}>
              {c.name}
            </Link>
          ))}
        </div>

        {products.length === 0 ? (
          <div className="reveal mx-auto mt-12 flex max-w-md flex-col items-center gap-3 rounded-3xl border border-dashed border-violet-200 bg-white p-10 text-navy-500">
            <BookOpen size={32} className="text-violet-300" />
            <p className="text-sm">No products published in this category yet.</p>
          </div>
        ) : (
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {products.map((product, i) => (
              <Link
                key={product.id}
                href={`/products/${product.slug}`}
                style={delay(Math.min(i, 11) * 70)}
                className="reveal group flex flex-col overflow-hidden rounded-3xl border border-navy-100 bg-white shadow-sm transition-all hover:-translate-y-1 hover:border-violet-200 hover:shadow-xl"
              >
                <div className={`relative flex h-44 items-center justify-center overflow-hidden bg-gradient-to-br ${CARD_TINTS[i % CARD_TINTS.length]}`}>
                  {product.coverImageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={product.coverImageUrl}
                      alt=""
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                    />
                  ) : (
                    <ImageOff size={30} className="text-navy-300" />
                  )}
                  <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-violet-700 shadow-sm backdrop-blur">
                    {product.category.name}
                  </span>
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <h2 className="font-bold text-navy-900">{product.name}</h2>
                  <p className="mt-1 line-clamp-2 text-sm text-navy-600">{product.description}</p>
                  <div className="mt-auto flex items-center justify-between pt-4">
                    <span className="flex items-center text-lg font-extrabold text-navy-900">
                      <IndianRupee size={16} strokeWidth={2.5} />
                      {product.price.toString()}
                    </span>
                    <span className="rounded-full bg-violet-50 px-2.5 py-1 text-xs font-semibold text-violet-700">{product.fileFormat}</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </PageSection>
    </>
  );
}
