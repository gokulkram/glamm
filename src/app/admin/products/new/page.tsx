import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { ArrowLeft } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ProductForm } from "@/components/products/product-form";
import { createProduct } from "@/app/actions/products";

export default async function NewProductPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/products/new");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const categories = await prisma.productCategory.findMany({ orderBy: { name: "asc" } });

  return (
    <div className="mx-auto max-w-lg px-4 py-12 sm:px-6">
      <Link href="/admin/products" className="flex items-center gap-1.5 text-sm font-medium text-navy-600 hover:text-navy-900">
        <ArrowLeft size={14} />
        Digital Product Management
      </Link>
      <h1 className="mt-3 text-2xl font-semibold text-navy-900">Add product</h1>
      <div className="mt-6 rounded-xl border border-navy-100 bg-white p-6 shadow-sm">
        <ProductForm mode="create" categories={categories} action={createProduct} />
      </div>
    </div>
  );
}
