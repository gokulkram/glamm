import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { ArrowLeft } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createSupportCategory } from "@/app/actions/support";
import { Button } from "@/components/ui/button";
import { CategoryToggleButton } from "@/components/admin/category-toggle-button";

export default async function SupportCategoriesPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/tickets/categories");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const categories = await prisma.supportCategory.findMany({
    include: { _count: { select: { tickets: true } } },
    orderBy: { name: "asc" },
  });

  async function handleCreate(formData: FormData) {
    "use server";
    await createSupportCategory(formData);
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <Link href="/admin/tickets" className="flex items-center gap-1.5 text-sm font-medium text-navy-600 hover:text-navy-900">
        <ArrowLeft size={14} />
        Support Management
      </Link>

      <h1 className="mt-3 text-2xl font-semibold text-navy-900">Support Categories</h1>
      <p className="mt-1 text-sm text-navy-600">Members can tag a new ticket with one of these active categories.</p>

      <form action={handleCreate} className="mt-4 flex gap-2">
        <input
          name="name"
          placeholder="New category name"
          required
          className="flex-1 rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />
        <Button type="submit">Add category</Button>
      </form>

      <div className="mt-6 overflow-hidden rounded-xl border border-navy-100">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
          <thead className="bg-navy-50 text-left text-navy-500">
            <tr>
              <th className="px-4 py-2 font-medium">Name</th>
              <th className="px-4 py-2 font-medium">Tickets</th>
              <th className="px-4 py-2 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {categories.map((c) => (
              <tr key={c.id} className="border-t border-navy-100">
                <td className="px-4 py-2 text-navy-900">{c.name}</td>
                <td className="px-4 py-2 text-navy-700">{c._count.tickets}</td>
                <td className="px-4 py-2">
                  <CategoryToggleButton categoryId={c.id} isActive={c.isActive} />
                </td>
              </tr>
            ))}
            {categories.length === 0 && (
              <tr>
                <td colSpan={3} className="px-4 py-6 text-center text-navy-500">
                  No categories yet — add one above.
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
