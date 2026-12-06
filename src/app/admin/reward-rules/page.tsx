import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { RewardRuleToggle } from "@/components/admin/reward-rule-toggle";

export default async function AdminRewardRulesPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/reward-rules");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const rules = await prisma.rewardRule.findMany({ orderBy: { code: "asc" } });
  const anyEnabled = rules.some((r) => r.isEnabled);

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <h1 className="text-2xl font-semibold text-navy-900">Reward rules</h1>
      <p className="mt-1 text-sm text-navy-600">
        Silver and Golden Point rules are disabled by default. No code anywhere in this
        application credits points or pays money for registration, recruitment, or tree
        position. Enabling a rule here only turns on the ledger bookkeeping for that rule —
        it does not itself define or implement a payout mechanism, and must not be done
        without documented legal approval specific to that rule.
      </p>

      {anyEnabled && (
        <div className="mt-4 rounded-lg border border-red-300 bg-red-50 p-4 text-sm font-medium text-red-800">
          ⚠ At least one reward rule is currently ENABLED. Confirm legal approval is
          documented (see each rule&apos;s note below) before relying on this in production.
        </div>
      )}

      <div className="mt-6 space-y-4">
        {rules.map((rule) => (
          <div key={rule.id} className="rounded-xl border border-navy-100 bg-white p-6 shadow-sm">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-semibold text-navy-900">{rule.name}</p>
                <p className="mt-1 text-sm text-navy-600">{rule.description}</p>
              </div>
              <span
                className={
                  rule.isEnabled
                    ? "rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-700"
                    : "rounded-full bg-navy-100 px-2 py-0.5 text-xs font-medium text-navy-600"
                }
              >
                {rule.isEnabled ? "ENABLED" : "Disabled"}
              </span>
            </div>

            <div className="mt-3 rounded-lg bg-navy-50 p-3 text-xs">
              <p className="font-medium text-navy-700">Draft config (not an implemented calculation):</p>
              <pre className="mt-1 overflow-x-auto text-navy-600">
                {JSON.stringify(rule.config, null, 2)}
              </pre>
            </div>

            <p className="mt-3 text-xs text-navy-500">
              <span className="font-medium">Note:</span> {rule.legalReviewNote}
            </p>

            <div className="mt-4">
              <RewardRuleToggle ruleId={rule.id} isEnabled={rule.isEnabled} />
            </div>
          </div>
        ))}
      </div>

      <p className="mt-8 rounded-lg bg-navy-50 p-4 text-xs text-navy-500">
        The precise definitions of &quot;completed position&quot; and &quot;last row&quot; referenced in these
        draft configs are not yet finalized or implemented as a calculation — that depends on
        the exact compensation plan the business owner and legal counsel approve. This screen
        only exposes the on/off switch and an audit trail; it does not compute or pay anything.
      </p>
    </div>
  );
}
