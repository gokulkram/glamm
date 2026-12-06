import Link from "next/link";
import { MapPin, BookOpen, Users, ShieldCheck, Building2, Trophy, Droplet, Gift, ArrowRight, Info } from "lucide-react";
import { COMPANY_NAME, COMPANY_ADDRESS } from "@/lib/company";
import { PageHero, PageSection, SectionHeading, delay, heroPrimaryBtn, heroSecondaryBtn } from "@/components/layout/page-hero";

const PILLARS = [
  {
    title: "Digital products",
    text: "A growing catalogue of e-books, guides, templates, and tools, available to download after registration.",
    icon: BookOpen,
    tile: "from-indigo-500 to-violet-500",
    ring: "hover:ring-indigo-200",
  },
  {
    title: "Member community",
    text: "Members can register directly or through a friend's referral, track their own position, and connect with their team.",
    icon: Users,
    tile: "from-teal-500 to-emerald-500",
    ring: "hover:ring-teal-200",
  },
  {
    title: "Compliance first",
    text: "Any referral-linked reward is disabled pending documented legal review under applicable Indian direct-selling and consumer-protection regulations.",
    icon: ShieldCheck,
    tile: "from-purple-500 to-fuchsia-500",
    ring: "hover:ring-purple-200",
  },
];

const FACILITIES = [
  { href: "/cricket", label: "Cricket Tournament", image: "/facilities/cricket.svg", icon: Trophy },
  { href: "/blood-bank", label: "Blood Bank", image: "/facilities/blood-donor.svg", icon: Droplet },
  { href: "/products", label: "Digital Products", image: "/facilities/products.svg", icon: BookOpen },
  { href: "/achievers", label: "Gold Coins & Gifts", image: "/facilities/gold-gifts.svg", icon: Gift },
];

export default function AboutPage() {
  return (
    <>
      <PageHero
        theme="sky"
        eyebrow="About us"
        icon={Building2}
        title="About"
        highlight={COMPANY_NAME}
        subtitle={
          <p>
            Digital Product Hub is a digital products marketplace — e-books, guides, templates, and digital tools — built
            and operated by {COMPANY_NAME}.
          </p>
        }
        image="/facilities/company.svg"
        imageAlt={`${COMPANY_NAME} office`}
        actions={
          <>
            <Link href="/products" className={heroPrimaryBtn}>
              <BookOpen size={16} /> Explore products
            </Link>
            <Link href="/contact" className={heroSecondaryBtn}>
              Contact us <ArrowRight size={16} />
            </Link>
          </>
        }
      />

      <PageSection>
        <SectionHeading eyebrow="What we do" title="Built around three pillars" />
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {PILLARS.map((p, i) => {
            const Icon = p.icon;
            return (
              <div
                key={p.title}
                style={delay(i * 120)}
                className={`reveal card-hover rounded-3xl border border-navy-100 bg-white p-7 shadow-sm ring-4 ring-transparent ${p.ring}`}
              >
                <div className={`flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br ${p.tile} text-white shadow-lg`}>
                  <Icon size={26} />
                </div>
                <h3 className="mt-5 text-lg font-bold text-navy-900">{p.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-navy-600">{p.text}</p>
              </div>
            );
          })}
        </div>
      </PageSection>

      <PageSection className="pt-0">
        <SectionHeading eyebrow="Our community" title="More than a marketplace" />
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {FACILITIES.map((f, i) => {
            const Icon = f.icon;
            return (
              <Link
                key={f.href}
                href={f.href}
                style={delay(i * 100)}
                className="reveal group overflow-hidden rounded-3xl border border-navy-100 bg-white shadow-sm transition-all hover:-translate-y-1 hover:shadow-xl"
              >
                <div className="overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={f.image} alt="" className="aspect-[5/3] w-full object-cover transition-transform duration-500 group-hover:scale-110" />
                </div>
                <div className="flex items-center justify-between p-4">
                  <span className="flex items-center gap-2 font-semibold text-navy-900">
                    <Icon size={17} className="text-indigo-600" /> {f.label}
                  </span>
                  <ArrowRight size={16} className="text-navy-400 transition-transform group-hover:translate-x-1 group-hover:text-indigo-600" />
                </div>
              </Link>
            );
          })}
        </div>
      </PageSection>

      <PageSection className="grid gap-6 pt-0 lg:grid-cols-[2fr_1fr]">
        <div className="reveal flex gap-4 rounded-3xl border border-amber-200 bg-gradient-to-br from-amber-50 to-orange-50 p-6 text-sm leading-relaxed text-navy-700">
          <Info size={22} className="mt-0.5 shrink-0 text-amber-600" />
          <p>
            Digital Product Hub does not promise income, commissions, or returns from registration, recruitment, or tree
            position. Silver and Golden Points shown in a member&apos;s account are a non-monetary recognition system only,
            not cash or a withdrawable balance, until a specific reward rule has been legally reviewed and explicitly
            enabled by an administrator.
          </p>
        </div>
        <div style={delay(120)} className="reveal flex items-start gap-4 rounded-3xl bg-gradient-to-br from-sky-600 to-indigo-700 p-6 text-white shadow-lg">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/15">
            <MapPin size={22} />
          </div>
          <div>
            <p className="text-lg font-bold">{COMPANY_NAME}</p>
            <p className="mt-1 text-sm text-white/85">{COMPANY_ADDRESS}</p>
          </div>
        </div>
      </PageSection>
    </>
  );
}
