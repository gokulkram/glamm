import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getChatContacts } from "@/lib/chat";
import { MemberPageShell } from "@/components/dashboard/member-page-shell";

export default async function MemberProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/dashboard/products");
  if (session.user.role === "SUPER_ADMIN") redirect("/admin/products");

  const { user } = session;
  const isMember = user.role === "MEMBER";
  const { category } = await searchParams;

  const [treePlacement, products, categories, teamContacts] = await Promise.all([
    isMember ? prisma.treePlacement.findUnique({ where: { userId: user.id } }) : null,
    prisma.product.findMany({
      where: {
        isPublished: true,
        ...(category ? { category: { slug: category } } : {}),
      },
      include: { category: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.productCategory.findMany({ orderBy: { name: "asc" } }),
    isMember ? getChatContacts(user.id) : [],
  ]);

  return (
    <MemberPageShell
      name={user.name}
      memberId={user.memberId}
      isMember={isMember}
      level={treePlacement?.level ?? null}
      teamContacts={teamContacts}
    >
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-navy-900">Products</h2>
        <p className="text-sm text-navy-600">Prices shown in INR (₹).</p>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <Link
          href="/dashboard/products"
          className={`rounded-full px-3 py-1 text-sm font-medium transition-all ${!category ? "bg-gradient-to-r from-navy-900 to-indigo-800 text-white shadow-sm" : "bg-navy-50 text-navy-700 hover:bg-navy-100"}`}
        >
          All
        </Link>
        {categories.map((c) => (
          <Link
            key={c.id}
            href={`/dashboard/products?category=${c.slug}`}
            className={`rounded-full px-3 py-1 text-sm font-medium transition-all ${category === c.slug ? "bg-gradient-to-r from-navy-900 to-indigo-800 text-white shadow-sm" : "bg-navy-50 text-navy-700 hover:bg-navy-100"}`}
          >
            {c.name}
          </Link>
        ))}
      </div>

      {products.length === 0 ? (
        <p className="mt-10 text-navy-600">No products published in this category yet.</p>
      ) : (
        <div className="mt-6 grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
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
                <h3 className="mt-1 font-semibold text-navy-900">{product.name}</h3>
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
    </MemberPageShell>
  );
}
