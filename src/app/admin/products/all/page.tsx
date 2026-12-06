import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { ArrowLeft } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Button } from "@/components/ui/button";
import { PublishToggleButton } from "@/components/products/publish-toggle-button";

export default async function AdminAllProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ published?: string }>;
}) {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/products/all");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const { published } = await searchParams;

  const products = await prisma.product.findMany({
    where: published === "true" ? { isPublished: true } : {},
    include: { category: true },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="w-full px-4 py-12 sm:px-6 lg:px-10">
      <Link href="/admin/products" className="flex items-center gap-1.5 text-sm font-medium text-navy-600 hover:text-navy-900">
        <ArrowLeft size={14} />
        Digital Product Management
      </Link>

      <div className="mt-3 flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-navy-900">All Products</h1>
        <Link href="/admin/products/new">
          <Button>Add product</Button>
        </Link>
      </div>

      <div className="mt-6 overflow-hidden rounded-xl border border-navy-100">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
          <thead className="bg-navy-50 text-left text-navy-500">
            <tr>
              <th className="px-4 py-2 font-medium">Name</th>
              <th className="px-4 py-2 font-medium">Category</th>
              <th className="px-4 py-2 font-medium">Price</th>
              <th className="px-4 py-2 font-medium">Status</th>
              <th className="px-4 py-2 font-medium" />
            </tr>
          </thead>
          <tbody>
            {products.map((product) => (
              <tr key={product.id} className="border-t border-navy-100">
                <td className="px-4 py-2 font-medium text-navy-900">{product.name}</td>
                <td className="px-4 py-2 text-navy-700">{product.category.name}</td>
                <td className="px-4 py-2 text-navy-700">₹{product.price.toString()}</td>
                <td className="px-4 py-2">
                  <span
                    className={
                      product.isPublished
                        ? "rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700"
                        : "rounded-full bg-navy-100 px-2 py-0.5 text-xs font-medium text-navy-600"
                    }
                  >
                    {product.isPublished ? "Enabled" : "Disabled"}
                  </span>
                </td>
                <td className="px-4 py-2 text-right">
                  <div className="flex justify-end gap-3">
                    <Link href={`/admin/products/${product.id}/edit`} className="text-navy-700 underline">
                      Edit
                    </Link>
                    <PublishToggleButton productId={product.id} isPublished={product.isPublished} />
                  </div>
                </td>
              </tr>
            ))}
            {products.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-navy-500">
                  No products yet.
                </td>
              </tr>
            )}
          </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
