import Link from "next/link";
import { Crown } from "lucide-react";
import { DIRECTOR_THRESHOLD_POINTS } from "@/lib/directors";

export default function PublicDirectorsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <div className="text-center">
        <span className="rounded-full bg-navy-900/5 px-4 py-1 text-xs font-semibold uppercase tracking-wide text-navy-600">
          Recognition
        </span>
        <h1 className="text-gradient mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
          Director-Level List
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-navy-600">
          Based on the total Bonus Points a member has accumulated to date.
        </p>
      </div>

      <div className="mt-10 flex items-start gap-3 rounded-xl border border-navy-100 bg-white p-5 shadow-sm">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-gold-100 text-gold-700">
          <Crown size={18} />
        </div>
        <div>
          <h2 className="text-sm font-semibold text-navy-900">
            {DIRECTOR_THRESHOLD_POINTS.toLocaleString("en-IN")} Bonus Points to qualify
          </h2>
          <p className="mt-1 text-sm text-navy-600">
            Once a member&apos;s total approved Bonus Points exceed{" "}
            {DIRECTOR_THRESHOLD_POINTS.toLocaleString("en-IN")}, they appear on the Director-Level
            List, visible to other members once logged in.
          </p>
        </div>
      </div>

      <div className="mt-10 rounded-xl border border-navy-100 bg-navy-50 p-5 text-sm text-navy-700">
        <p>
          Every six months, the company may allocate a share of its profits among everyone on the
          Director-Level List, based on Bonus Points earned during that period. This page describes
          qualification only — it does not calculate or promise any profit-share amount. Any actual
          distribution is a separate, manually-administered process and is not guaranteed. Bonus
          Points are not cash or a withdrawable balance. See{" "}
          <Link href="/terms" className="underline">Terms &amp; Conditions</Link>.
        </p>
        <Link href="/dashboard/directors" className="mt-3 inline-block font-medium text-navy-900 underline">
          Log in to see your own Bonus Points and the full list
        </Link>
      </div>
    </div>
  );
}
