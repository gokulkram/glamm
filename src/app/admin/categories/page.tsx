import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { CreateCategoryForm } from "@/components/admin/create-category-form";

export default async function AdminCategoriesPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/categories");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const categories = await prisma.productCategory.findMany({
    include: { _count: { select: { products: true } } },
    orderBy: { name: "asc" },
  });

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <h1 className="text-2xl font-semibold text-navy-900">Product categories</h1>

      <div className="mt-6 rounded-xl border border-navy-100 bg-white p-6 shadow-sm">
        <CreateCategoryForm />
      </div>

      <div className="mt-6 overflow-hidden rounded-xl border border-navy-100">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
          <thead className="bg-navy-50 text-left text-navy-500">
            <tr>
              <th className="px-4 py-2 font-medium">Name</th>
              <th className="px-4 py-2 font-medium">Slug</th>
              <th className="px-4 py-2 font-medium">Products</th>
            </tr>
          </thead>
          <tbody>
            {categories.map((category) => (
              <tr key={category.id} className="border-t border-navy-100">
                <td className="px-4 py-2 text-navy-900">{category.name}</td>
                <td className="px-4 py-2 font-mono text-xs text-navy-500">{category.slug}</td>
                <td className="px-4 py-2 text-navy-700">{category._count.products}</td>
              </tr>
            ))}
          </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
