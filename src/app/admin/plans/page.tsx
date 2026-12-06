import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getAllPlans } from "@/lib/plans";
import { PlanForm } from "@/components/admin/plan-form";
import { PlanDeleteButton } from "@/components/admin/plan-delete-button";

export default async function AdminPlansPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/plans");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const items = await getAllPlans();

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <h1 className="text-2xl font-semibold text-navy-900">Plans</h1>
      <p className="mt-1 text-sm text-navy-600">
        Upload compensation/business plan images. They appear on the Plan Downloads page members reach from their
        dashboard.
      </p>

      <div className="mt-6 rounded-xl border border-navy-100 bg-white p-5 shadow-sm">
        <h2 className="text-sm font-semibold text-navy-900">New plan image</h2>
        <div className="mt-3">
          <PlanForm />
        </div>
      </div>

      <div className="mt-8 space-y-3">
        {items.map((item) => (
          <div key={item.id} className="flex items-start gap-3 rounded-xl border border-navy-100 bg-white p-4 shadow-sm">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={item.imageUrl} alt="" className="h-16 w-24 shrink-0 rounded-lg object-cover" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-navy-900">{item.title ?? "Untitled plan"}</p>
              <p className="mt-1 text-xs text-navy-400">
                Uploaded by {item.createdBy.name} · {item.createdAt.toLocaleDateString("en-IN")}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <PlanDeleteButton id={item.id} />
            </div>
          </div>
        ))}
        {items.length === 0 && <p className="text-sm text-navy-500">No plan images uploaded yet.</p>}
      </div>
    </div>
  );
}
