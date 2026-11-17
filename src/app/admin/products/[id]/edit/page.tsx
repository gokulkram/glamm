import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { ArrowLeft } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ProductForm } from "@/components/products/product-form";
import { updateProduct } from "@/app/actions/products";

export default async function EditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/products/all");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const { id } = await params;
  const [product, categories] = await Promise.all([
    prisma.product.findUnique({ where: { id } }),
    prisma.productCategory.findMany({ orderBy: { name: "asc" } }),
  ]);

  if (!product) notFound();

  const boundUpdate = updateProduct.bind(null, product.id);

  return (
    <div className="mx-auto max-w-lg px-4 py-12 sm:px-6">
      <Link href="/admin/products/all" className="flex items-center gap-1.5 text-sm font-medium text-navy-600 hover:text-navy-900">
        <ArrowLeft size={14} />
        All Products
      </Link>
      <h1 className="mt-3 text-2xl font-semibold text-navy-900">Edit product</h1>
      <div className="mt-6 rounded-xl border border-navy-100 bg-white p-6 shadow-sm">
        <ProductForm
          mode="edit"
          categories={categories}
          action={boundUpdate}
          defaultValues={{
            name: product.name,
            slug: product.slug,
            categoryId: product.categoryId,
            description: product.description,
            price: product.price.toString(),
            fileFormat: product.fileFormat,
            coverImageUrl: product.coverImageUrl ?? "",
            previewUrl: product.previewUrl ?? "",
            isPublished: product.isPublished,
          }}
        />
      </div>
    </div>
  );
}
