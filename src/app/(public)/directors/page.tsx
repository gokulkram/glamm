import Link from "next/link";
import { Crown, Star, CalendarClock, ListChecks, LogIn, Info } from "lucide-react";
import { DIRECTOR_THRESHOLD_POINTS } from "@/lib/directors";
import { PageHero, PageSection, SectionHeading, delay, heroPrimaryBtn } from "@/components/layout/page-hero";

export default function PublicDirectorsPage() {
  const threshold = DIRECTOR_THRESHOLD_POINTS.toLocaleString("en-IN");
  const steps = [
    {
      title: "Earn Bonus Points",
      text: "Your approved Bonus Points add up over time on your dashboard.",
      icon: Star,
      tile: "from-amber-400 to-orange-500",
    },
    {
      title: `Cross ${threshold}`,
      text: `Once your total approved Bonus Points exceed ${threshold}, you qualify.`,
      icon: ListChecks,
      tile: "from-violet-500 to-purple-600",
    },
    {
      title: "Join the list",
      text: "You appear on the Director-Level List, visible to other members once logged in.",
      icon: Crown,
      tile: "from-pink-500 to-rose-500",
    },
    {
      title: "Six-monthly review",
      text: "The company may allocate a profit share among listed members every six months.",
      icon: CalendarClock,
      tile: "from-sky-500 to-indigo-600",
    },
  ];

  return (
    <>
      <PageHero
        theme="purple"
        eyebrow="Recognition"
        icon={Crown}
        title="Director-Level"
        highlight="List"
        subtitle={<p>Based on the total Bonus Points a member has accumulated to date.</p>}
        image="/facilities/directors.svg"
        imageAlt="Directors on a winners podium under a golden crown"
        stats={[{ value: threshold, label: "Bonus Points to qualify" }, { value: "6 months", label: "Review cycle" }]}
        actions={
          <Link href="/dashboard/directors" className={heroPrimaryBtn}>
            <LogIn size={16} /> See your points & the full list
          </Link>
        }
      />

      <PageSection>
        <SectionHeading eyebrow="How it works" title="Your path to the Director-Level List" />
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((s, i) => {
            const Icon = s.icon;
            return (
              <div key={s.title} style={delay(i * 120)} className="reveal card-hover relative rounded-3xl border border-navy-100 bg-white p-6 shadow-sm">
                <span className="absolute right-5 top-4 text-5xl font-black text-navy-100">{i + 1}</span>
                <div className={`flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br ${s.tile} text-white shadow-lg`}>
                  <Icon size={26} />
                </div>
                <h3 className="mt-5 text-lg font-bold text-navy-900">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-navy-600">{s.text}</p>
              </div>
            );
          })}
        </div>
      </PageSection>

      <PageSection className="pt-0">
        <div className="reveal flex gap-4 rounded-3xl border border-violet-200 bg-gradient-to-br from-violet-50 to-fuchsia-50 p-6 text-sm leading-relaxed text-navy-700">
          <Info size={22} className="mt-0.5 shrink-0 text-violet-600" />
          <p>
            Every six months, the company may allocate a share of its profits among everyone on the Director-Level List,
            based on Bonus Points earned during that period. This page describes qualification only — it does not
            calculate or promise any profit-share amount. Any actual distribution is a separate, manually-administered
            process and is not guaranteed. Bonus Points are not cash or a withdrawable balance. See{" "}
            <Link href="/terms" className="font-semibold text-violet-700 underline">Terms &amp; Conditions</Link>.
          </p>
        </div>
      </PageSection>
    </>
  );
}
