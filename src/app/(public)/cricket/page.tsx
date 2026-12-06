import Link from "next/link";
import { Trophy, Users, Sparkles, ArrowRight, LogIn, ClipboardList, Hash, CalendarDays } from "lucide-react";
import { SQUAD_SIZE } from "@/lib/cricket";
import { PageHero, PageSection, SectionHeading, delay, heroPrimaryBtn, heroSecondaryBtn } from "@/components/layout/page-hero";

export default function PublicCricketPage() {
  const steps = [
    {
      title: `Build a ${SQUAD_SIZE}-member team`,
      text: "Gather your squad from members who joined via Referral Entry.",
      icon: Users,
      tile: "from-green-500 to-emerald-600",
    },
    {
      title: "Enter player details",
      text: "Name, age, mobile and playing role for each player.",
      icon: ClipboardList,
      tile: "from-sky-500 to-indigo-600",
    },
    {
      title: "Get your team code",
      text: "Every registered team receives a unique team code.",
      icon: Hash,
      tile: "from-violet-500 to-purple-600",
    },
    {
      title: "Play the tournament",
      text: "Rules, schedule and venue are shared with registered teams separately.",
      icon: CalendarDays,
      tile: "from-amber-400 to-orange-500",
    },
  ];

  return (
    <>
      <PageHero
        theme="green"
        eyebrow="Tournament"
        icon={Trophy}
        title="Cricket"
        highlight="Tournament"
        subtitle={
          <p>
            The organization is hosting a cricket tournament with a 1st prize of{" "}
            <span className="font-bold text-amber-300">₹2,00,000</span> along with a trophy.
          </p>
        }
        image="/facilities/cricket.svg"
        imageAlt="Cricket pitch with bat, ball and stumps"
        stats={[
          { value: "₹2,00,000", label: "1st prize + trophy" },
          { value: String(SQUAD_SIZE), label: "Players per team" },
        ]}
        actions={
          <>
            <Link href="/dashboard/cricket" className={heroPrimaryBtn}>
              Register now <ArrowRight size={16} />
            </Link>
            <Link href="/dashboard/cricket" className={heroSecondaryBtn}>
              <LogIn size={16} /> Log in to register your team
            </Link>
          </>
        }
      />

      <PageSection>
        <div className="reveal relative isolate overflow-hidden rounded-3xl bg-gradient-to-r from-amber-400 via-yellow-400 to-orange-400 p-8 text-navy-950 shadow-xl sm:p-10">
          <Trophy aria-hidden="true" size={180} className="animate-float-slow absolute -right-6 -top-6 -z-10 text-white/30" />
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/60 px-3 py-1 text-xs font-bold uppercase tracking-wide">
            <Sparkles size={13} /> Win big!
          </span>
          <h2 className="mt-3 text-3xl font-extrabold sm:text-4xl">1st Prize: ₹2,00,000 + Trophy</h2>
          <p className="mt-3 max-w-2xl text-sm font-medium text-navy-900/80 sm:text-base">
            Entry is free team registration — not a cash reward tied to referrals or tree position. Tournament rules,
            schedule, and venue will be shared with registered teams separately.
          </p>
        </div>
      </PageSection>

      <PageSection className="pt-0">
        <SectionHeading eyebrow="How to enter" title="From squad to scoreboard" />
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((s, i) => {
            const Icon = s.icon;
            return (
              <div key={s.title} style={delay(i * 110)} className="reveal card-hover relative rounded-3xl border border-navy-100 bg-white p-6 shadow-sm">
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
    </>
  );
}
