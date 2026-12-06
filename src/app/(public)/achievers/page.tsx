import Link from "next/link";
import { Trophy, Users, Layers, Sparkles, Coins } from "lucide-react";

const BADGES = [
  { label: "Getting Started", description: "Completed registration", icon: Sparkles, accent: "bg-blue-100 text-blue-600" },
  { label: "Team Builder", description: "Placed your first direct team member", icon: Users, accent: "bg-teal-100 text-teal-600" },
  { label: "Full House", description: "Filled all 3 direct team slots", icon: Trophy, accent: "bg-pink-100 text-pink-600" },
  { label: "Deep Roots", description: "Reached level 5 in the tree", icon: Layers, accent: "bg-purple-100 text-purple-600" },
  { label: "Point Earner", description: "Earned your first points", icon: Coins, accent: "bg-amber-100 text-amber-600" },
];

export default function AchieversPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <div className="text-center">
        <span className="rounded-full bg-navy-900/5 px-4 py-1 text-xs font-semibold uppercase tracking-wide text-navy-600">
          Recognition
        </span>
        <h1 className="text-gradient mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
          Achievers
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-navy-600">
          Milestone badges members unlock as they grow their team — a non-monetary recognition
          system, visible on each member&apos;s own dashboard.
        </p>
      </div>

      <div className="mt-10 grid gap-4 sm:grid-cols-2">
        {BADGES.map((badge) => {
          const Icon = badge.icon;
          return (
            <div key={badge.label} className="flex items-start gap-3 rounded-xl border border-navy-100 bg-white p-5 shadow-sm">
              <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${badge.accent}`}>
                <Icon size={18} />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-navy-900">{badge.label}</h2>
                <p className="mt-1 text-xs text-navy-500">{badge.description}</p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-10 rounded-xl border border-navy-100 bg-navy-50 p-5 text-center text-sm text-navy-700">
        <p>
          Badges and points are a non-monetary recognition system only — not cash or a withdrawable
          balance.
        </p>
        <Link href="/login" className="mt-3 inline-block font-medium text-navy-900 underline">
          Log in to see your own achievements
        </Link>
      </div>
    </div>
  );
}
