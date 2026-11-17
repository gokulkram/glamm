import Link from "next/link";
import { Download, ShoppingBag, LogIn } from "lucide-react";
import { getPlans } from "@/lib/plans";

export default async function DownloadPage() {
  const plans = await getPlans();

  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <div className="text-center">
        <span className="rounded-full bg-navy-900/5 px-4 py-1 text-xs font-semibold uppercase tracking-wide text-navy-600">
          Downloads
        </span>
        <h1 className="text-gradient mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
          Download your products
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-navy-600">
          Every digital product — e-books, guides, templates, and tools — is unlocked for download
          after you register and complete your purchase. Browse the catalogue, choose a product,
          and your download link appears on the order page right after payment.
        </p>
      </div>

      <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
        <Link
          href="/products"
          className="inline-flex items-center gap-2 rounded-lg bg-navy-900 px-5 py-2.5 text-sm font-medium text-white shadow-sm transition-all hover:-translate-y-0.5 hover:bg-navy-800 hover:shadow-md"
        >
          <ShoppingBag size={16} />
          Browse products
        </Link>
        <Link
          href="/login"
          className="inline-flex items-center gap-2 rounded-lg border border-navy-200 px-5 py-2.5 text-sm font-medium text-navy-700 hover:bg-navy-50"
        >
          <LogIn size={16} />
          Log in to your downloads
        </Link>
      </div>

      <div className="mt-10 flex items-start gap-3 rounded-lg border border-navy-100 bg-navy-50 p-4 text-sm text-navy-700">
        <Download size={18} className="mt-0.5 shrink-0 text-navy-500" />
        <p>
          Already purchased? Log in and open your order from{" "}
          <span className="font-medium text-navy-900">Dashboard → My Profile</span> or your order
          confirmation link to re-download within your allowed download limit.
        </p>
      </div>

      {plans.length > 0 && (
        <div className="mt-12">
          <h2 className="text-center text-xl font-semibold text-navy-900">Business Plan</h2>
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            {plans.map((plan) => (
              <a
                key={plan.id}
                href={plan.imageUrl}
                target="_blank"
                rel="noreferrer"
                className="card-hover block overflow-hidden rounded-2xl border border-navy-100 bg-white shadow-sm"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={plan.imageUrl} alt={plan.title ?? "Plan"} className="h-56 w-full object-cover" />
                {plan.title && <p className="p-3 text-sm font-medium text-navy-800">{plan.title}</p>}
              </a>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
