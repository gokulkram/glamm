import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import { authOptions } from "@/lib/auth";

const RULES = [
  "The referral code must be an existing Member ID — unrecognized codes are rejected.",
  "The code's owner must have the MEMBER role — a Customer's or admin's Member ID can't be used to sponsor a referral.",
  "The code's owner must be ACTIVE — PENDING, SUSPENDED, or INACTIVE members can't sponsor new referrals.",
  "Referral signups are rate-limited to 10 attempts per IP address per hour, to slow down automated abuse.",
  "The new member's email and mobile number must both be unique — a referral signup using an already-registered email or mobile is rejected (see Duplicate Referral Detection).",
  "Tree placement itself is never trusted from the referral link — the server always re-validates the sponsor and finds an open slot in their subtree, with spillover if their 3 direct slots are full.",
];

export default async function ReferralValidationPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/referral-management/validation");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <Link href="/admin/referral-management" className="flex items-center gap-1.5 text-sm font-medium text-navy-600 hover:text-navy-900">
        <ArrowLeft size={14} />
        Referral Management
      </Link>

      <h1 className="mt-3 text-2xl font-semibold text-navy-900">Referral Validation</h1>
      <p className="mt-1 text-sm text-navy-600">
        These rules are hardcoded in the registration flow and apply to every referral signup — this page
        is a reference, not a settings form, since nothing here is currently configurable.
      </p>

      <ul className="mt-6 space-y-3">
        {RULES.map((rule) => (
          <li key={rule} className="flex items-start gap-2 rounded-lg border border-navy-100 bg-white p-4 text-sm text-navy-700">
            <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-green-600" />
            {rule}
          </li>
        ))}
      </ul>

      <p className="mt-6 text-xs text-navy-500">
        What&apos;s not yet validated: there&apos;s no per-sponsor referral rate limit (only the per-IP
        limit above), and failed referral attempts other than duplicate accounts aren&apos;t logged.
      </p>
    </div>
  );
}
