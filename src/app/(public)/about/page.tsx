import { MapPin, BookOpen, Users, ShieldCheck } from "lucide-react";
import { COMPANY_NAME, COMPANY_ADDRESS } from "@/lib/company";

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <div className="text-center">
        <span className="rounded-full bg-navy-900/5 px-4 py-1 text-xs font-semibold uppercase tracking-wide text-navy-600">
          About Us
        </span>
        <h1 className="text-gradient mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
          About {COMPANY_NAME}
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-navy-600">
          Digital Product Hub is a digital products marketplace — e-books, guides, templates, and
          digital tools — built and operated by {COMPANY_NAME}.
        </p>
      </div>

      <div className="mt-10 grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-navy-100 bg-white p-5 shadow-sm">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-100 text-blue-600">
            <BookOpen size={18} />
          </div>
          <h2 className="mt-3 text-sm font-semibold text-navy-900">Digital products</h2>
          <p className="mt-1 text-xs text-navy-500">
            A growing catalogue of e-books, guides, templates, and tools, available to download
            after registration.
          </p>
        </div>
        <div className="rounded-xl border border-navy-100 bg-white p-5 shadow-sm">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-teal-100 text-teal-600">
            <Users size={18} />
          </div>
          <h2 className="mt-3 text-sm font-semibold text-navy-900">Member community</h2>
          <p className="mt-1 text-xs text-navy-500">
            Members can register directly or through a friend&apos;s referral, track their own
            position, and connect with their team.
          </p>
        </div>
        <div className="rounded-xl border border-navy-100 bg-white p-5 shadow-sm">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-purple-100 text-purple-600">
            <ShieldCheck size={18} />
          </div>
          <h2 className="mt-3 text-sm font-semibold text-navy-900">Compliance first</h2>
          <p className="mt-1 text-xs text-navy-500">
            Any referral-linked reward is disabled pending documented legal review under
            applicable Indian direct-selling and consumer-protection regulations.
          </p>
        </div>
      </div>

      <div className="mt-10 rounded-xl border border-navy-100 bg-navy-50 p-5 text-sm text-navy-700">
        <p>
          Digital Product Hub does not promise income, commissions, or returns from registration,
          recruitment, or tree position. Silver and Golden Points shown in a member&apos;s account
          are a non-monetary recognition system only, not cash or a withdrawable balance, until a
          specific reward rule has been legally reviewed and explicitly enabled by an
          administrator.
        </p>
      </div>

      <div className="mt-8 flex items-start gap-3 rounded-lg border border-navy-100 bg-white p-4 text-sm text-navy-700 shadow-sm">
        <MapPin size={18} className="mt-0.5 shrink-0 text-navy-500" />
        <div>
          <p className="font-semibold text-navy-900">{COMPANY_NAME}</p>
          <p>{COMPANY_ADDRESS}</p>
        </div>
      </div>
    </div>
  );
}
