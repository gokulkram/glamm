import Link from "next/link";
import { Trophy, Users, Layers, Sparkles, Coins, Award, LogIn, Info } from "lucide-react";
import { PageHero, PageSection, SectionHeading, delay, heroPrimaryBtn } from "@/components/layout/page-hero";

const BADGES = [
  { label: "Getting Started", description: "Completed registration", icon: Sparkles, tile: "from-sky-500 to-blue-600", glow: "hover:shadow-blue-200" },
  { label: "Team Builder", description: "Placed your first direct team member", icon: Users, tile: "from-teal-500 to-emerald-600", glow: "hover:shadow-teal-200" },
  { label: "Full House", description: "Filled all 3 direct team slots", icon: Trophy, tile: "from-pink-500 to-rose-600", glow: "hover:shadow-pink-200" },
  { label: "Deep Roots", description: "Reached level 5 in the tree", icon: Layers, tile: "from-violet-500 to-purple-600", glow: "hover:shadow-violet-200" },
  { label: "Point Earner", description: "Earned your first points", icon: Coins, tile: "from-amber-400 to-orange-500", glow: "hover:shadow-amber-200" },
];

export default function AchieversPage() {
  return (
    <>
      <PageHero
        theme="orange"
        eyebrow="Recognition"
        icon={Award}
        title="Our"
        highlight="Achievers"
        subtitle={
          <p>
            Milestone badges members unlock as they grow their team — a non-monetary recognition system, visible on each
            member&apos;s own dashboard.
          </p>
        }
        image="/facilities/achievers.svg"
        imageAlt="Trophy surrounded by milestone badges"
        stats={[{ value: String(BADGES.length), label: "Badges to unlock" }]}
        actions={
          <Link href="/login" className={heroPrimaryBtn}>
            <LogIn size={16} /> See your achievements
          </Link>
        }
      />

      <PageSection>
        <SectionHeading eyebrow="Milestones" title="Badges you can unlock" />
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-5">
          {BADGES.map((badge, i) => {
            const Icon = badge.icon;
            return (
              <div
                key={badge.label}
                style={delay(i * 100)}
                className={`reveal group flex flex-col items-center rounded-3xl border border-navy-100 bg-white p-7 text-center shadow-sm transition-all hover:-translate-y-1 hover:shadow-2xl ${badge.glow}`}
              >
                <div
                  className={`flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br ${badge.tile} text-white shadow-lg ring-8 ring-navy-50 transition-transform duration-500 group-hover:rotate-[360deg]`}
                >
                  <Icon size={32} />
                </div>
                <span className="mt-4 text-xs font-bold uppercase tracking-widest text-navy-400">Badge {i + 1}</span>
                <h3 className="mt-1 text-lg font-bold text-navy-900">{badge.label}</h3>
                <p className="mt-1 text-sm text-navy-600">{badge.description}</p>
              </div>
            );
          })}
        </div>
      </PageSection>

      <PageSection className="pt-0">
        <div className="reveal flex gap-4 rounded-3xl border border-amber-200 bg-gradient-to-br from-amber-50 to-orange-50 p-6 text-sm text-navy-700">
          <Info size={22} className="mt-0.5 shrink-0 text-amber-600" />
          <p>Badges and points are a non-monetary recognition system only — not cash or a withdrawable balance.</p>
        </div>
      </PageSection>
    </>
  );
}
