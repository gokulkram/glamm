import { Layers, Users, Award, ShieldCheck } from "lucide-react";

export default function PlanBenefitsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <div className="text-center">
        <span className="rounded-full bg-navy-900/5 px-4 py-1 text-xs font-semibold uppercase tracking-wide text-navy-600">
          Our Plan
        </span>
        <h1 className="text-gradient mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
          Plan &amp; benefits
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-navy-600">
          A simple 3-leg tree structure built around sharing digital products with your network.
        </p>
      </div>

      <div className="mt-10 grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-navy-100 bg-white p-5 shadow-sm">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-100 text-blue-600">
            <Layers size={18} />
          </div>
          <h2 className="mt-3 text-sm font-semibold text-navy-900">3-leg tree structure</h2>
          <p className="mt-1 text-xs text-navy-500">
            Every member has up to 3 direct slots, with spillover placement up to 10 levels deep.
          </p>
        </div>
        <div className="rounded-xl border border-navy-100 bg-white p-5 shadow-sm">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-teal-100 text-teal-600">
            <Users size={18} />
          </div>
          <h2 className="mt-3 text-sm font-semibold text-navy-900">Direct &amp; referral entry</h2>
          <p className="mt-1 text-xs text-navy-500">
            Join directly or through a sponsor&apos;s referral link, and track your own tree and
            level chart from your dashboard.
          </p>
        </div>
        <div className="rounded-xl border border-navy-100 bg-white p-5 shadow-sm">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-100 text-amber-600">
            <Award size={18} />
          </div>
          <h2 className="mt-3 text-sm font-semibold text-navy-900">Recognition badges</h2>
          <p className="mt-1 text-xs text-navy-500">
            Non-monetary achievement badges and points mark milestones like your first referral or
            a full team.
          </p>
        </div>
      </div>

      <div className="mt-10 flex items-start gap-3 rounded-xl border border-navy-100 bg-navy-50 p-5 text-sm text-navy-700">
        <ShieldCheck size={18} className="mt-0.5 shrink-0 text-navy-500" />
        <p>
          Digital Product Hub does not promise income, commissions, or returns from registration,
          recruitment, or tree position. Full compensation plan terms — including any
          referral-linked reward — are published only after documented legal review under
          applicable regulations, and are disabled by default until then.
        </p>
      </div>
    </div>
  );
}
