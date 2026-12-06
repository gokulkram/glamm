import Link from "next/link";
import { Trophy, Users } from "lucide-react";
import { SQUAD_SIZE } from "@/lib/cricket";

export default function PublicCricketPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <div className="text-center">
        <span className="rounded-full bg-navy-900/5 px-4 py-1 text-xs font-semibold uppercase tracking-wide text-navy-600">
          Tournament
        </span>
        <h1 className="text-gradient mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
          🏏 Cricket Tournament
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-navy-600">
          The organization is hosting a cricket tournament with a 1st prize of ₹2,00,000 along
          with a trophy.
        </p>
      </div>

      <div className="mt-10 flex items-start gap-3 rounded-xl border border-navy-100 bg-white p-5 shadow-sm">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-gold-100 text-gold-700">
          <Trophy size={18} />
        </div>
        <div>
          <h2 className="text-sm font-semibold text-navy-900">1st Prize: ₹2,00,000 + Trophy</h2>
          <p className="mt-1 text-sm text-navy-600">
            Entry is free team registration — not a cash reward tied to referrals or tree
            position. Tournament rules, schedule, and venue will be shared with registered teams
            separately.
          </p>
        </div>
      </div>

      <div className="mt-4 flex items-start gap-3 rounded-xl border border-navy-100 bg-white p-5 shadow-sm">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-100 text-blue-600">
          <Users size={18} />
        </div>
        <div>
          <h2 className="text-sm font-semibold text-navy-900">Register a {SQUAD_SIZE}-member team</h2>
          <p className="mt-1 text-sm text-navy-600">
            Enter each player&apos;s basic details (name, age, mobile, playing role) and get a
            unique team code. Registration is open to members who joined via Referral Entry.
          </p>
        </div>
      </div>

      <div className="mt-10 rounded-xl border border-navy-100 bg-navy-50 p-5 text-center text-sm text-navy-700">
        <Link href="/dashboard/cricket" className="font-medium text-navy-900 underline">
          Log in to register your team
        </Link>
      </div>
    </div>
  );
}
