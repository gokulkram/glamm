import Link from "next/link";
import { Trophy, MessageCircle, Coins, Droplet, BookOpen, ArrowRight, Users, UserPlus, ShieldCheck, type LucideIcon } from "lucide-react";
import { LoginForm } from "@/components/auth/login-form";
import { DirectEntryForm } from "@/components/registration/direct-entry-form";
import { ReferralEntryForm } from "@/components/registration/referral-entry-form";
import { getRegistrationOrderAmountInr } from "@/lib/registration/order";
import { COMPANY_NAME } from "@/lib/company";

type Facility = {
  href?: string;
  image: string;
  title: string;
  text: string;
  icon: LucideIcon;
  tone: keyof typeof TONES;
};

const FACILITIES: Facility[] = [
  {
    image: "/facilities/chat.svg",
    title: "Chat & Friends",
    text: "Message your team one-to-one, add friends and see who's online.",
    icon: MessageCircle,
    tone: "sky",
  },
  {
    href: "/achievers",
    image: "/facilities/gold-gifts.svg",
    title: "Gold Coins & Gifts",
    text: "Earn golden points, star gifts and 50-day prizes.",
    icon: Coins,
    tone: "amber",
  },
  {
    href: "/blood-bank",
    image: "/facilities/blood-donor.svg",
    title: "Blood Donor",
    text: "Join the donor list and find blood quickly when it's needed.",
    icon: Droplet,
    tone: "rose",
  },
  {
    href: "/products",
    image: "/facilities/products.svg",
    title: "Our Products",
    text: "E-books, guides, templates and tools — download after registration.",
    icon: BookOpen,
    tone: "violet",
  },
];

const TONES = {
  sky: { ring: "hover:ring-sky-300", badge: "bg-sky-500", text: "text-sky-700" },
  amber: { ring: "hover:ring-amber-300", badge: "bg-amber-500", text: "text-amber-700" },
  rose: { ring: "hover:ring-rose-300", badge: "bg-rose-500", text: "text-rose-700" },
  violet: { ring: "hover:ring-violet-300", badge: "bg-violet-600", text: "text-violet-700" },
} as const;

type PanelKey = "login" | "direct" | "referral";

const PANEL_TABS: { key: PanelKey; label: string }[] = [
  { key: "login", label: "Member Login" },
  { key: "direct", label: "Direct Entry" },
  { key: "referral", label: "Referral Entry" },
];

const PANEL_HEADINGS: Record<PanelKey, { badge: string; title: string; text: string }> = {
  login: { badge: "Members", title: "Member Login", text: "Use the email and password from your registration." },
  direct: { badge: "Registration", title: "Direct Entry", text: "Register directly. Your account activates once your payment is verified." },
  referral: { badge: "Registration", title: "Referral Entry", text: "Joining through a friend's referral link or Member ID." },
};

function panelHref(key: PanelKey, callbackUrl?: string) {
  const qs = new URLSearchParams();
  if (key !== "login") qs.set("form", key);
  if (callbackUrl) qs.set("callbackUrl", callbackUrl);
  const s = qs.toString();
  return s ? `/login?${s}` : "/login";
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string; form?: string; ref?: string }>;
}) {
  const params = await searchParams;
  // Only same-site paths: a shared login link must never send someone to another website.
  const requested = params.callbackUrl ?? "";
  const callbackUrl = requested.startsWith("/") && !requested.startsWith("//") && !requested.startsWith("/\\") ? requested : "/dashboard";
  const panel: PanelKey = params.form === "direct" || params.form === "referral" ? params.form : "login";
  const heading = PANEL_HEADINGS[panel];
  const amountInr = panel === "login" ? 0 : await getRegistrationOrderAmountInr();

  return (
    <div className="relative isolate overflow-hidden px-4 py-10 sm:px-6 lg:px-12 lg:py-14">
      {/* Colourful background */}
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-br from-indigo-50 via-white to-pink-50" />
      <div aria-hidden="true" className="absolute -left-32 -top-32 -z-10 h-96 w-96 rounded-full bg-indigo-300/30 blur-3xl" />
      <div aria-hidden="true" className="absolute -right-24 top-1/3 -z-10 h-80 w-80 rounded-full bg-pink-300/30 blur-3xl" />
      <div aria-hidden="true" className="absolute bottom-0 left-1/3 -z-10 h-72 w-72 rounded-full bg-amber-200/40 blur-3xl" />

      <div className="grid w-full items-start gap-10 lg:grid-cols-[minmax(0,1.6fr)_minmax(340px,1fr)] xl:gap-14">
        {/* Facilities — shown after the login box on phones */}
        <div className="order-2 animate-slide-up lg:order-1">
          <h2 className="text-3xl font-extrabold tracking-tight text-navy-900 sm:text-4xl">
            Welcome back to{" "}
            <span className="bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 bg-clip-text text-transparent">
              {COMPANY_NAME}
            </span>
          </h2>
          <p className="mt-3 max-w-2xl text-navy-600">
            One community — play cricket, chat with your team, earn golden points and gifts, help save lives, and explore
            our digital products.
          </p>

          {/* Cricket tournament — the highlight */}
          <Link
            href="/cricket"
            className="group relative mt-7 grid overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-500 via-green-600 to-teal-700 text-white shadow-xl transition-transform hover:-translate-y-1 md:grid-cols-[1fr_1.1fr]"
          >
            <div className="relative z-10 p-6 sm:p-8">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-300 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-amber-950 shadow">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-red-600" /> Featured
              </span>
              <h3 className="mt-4 text-3xl font-extrabold leading-tight">Cricket Tournament</h3>
              <p className="mt-2 max-w-sm text-sm text-white/85">
                Build your team, register for the tournament and play with members from across the community.
              </p>
              <span className="mt-5 inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-bold text-green-700 shadow group-hover:bg-amber-300 group-hover:text-amber-950">
                <Trophy size={16} /> See the tournament
                <ArrowRight size={15} className="transition-transform group-hover:translate-x-1" />
              </span>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/facilities/cricket.svg"
              alt="Cricket ground with bat, ball, stumps and trophy"
              className="h-56 w-full object-cover md:h-full md:min-h-[240px]"
            />
          </Link>

          {/* Other facilities, each with its picture */}
          <div className="mt-5 grid gap-5 sm:grid-cols-2 2xl:grid-cols-4">
            {FACILITIES.map((f) => (
              <FacilityCard key={f.title} facility={f} />
            ))}
          </div>

          <p className="mt-6 flex items-start gap-1.5 text-xs text-navy-400">
            <ShieldCheck size={13} className="mt-0.5 shrink-0" />
            Any referral-linked reward is disabled pending documented legal review under applicable regulations.
          </p>
        </div>

        {/* Login */}
        <div className="order-1 mx-auto flex w-full max-w-md flex-col gap-5 animate-slide-up lg:sticky lg:top-28 lg:order-2 lg:max-w-none">
          {/* Switch between login and the two registration forms */}
          <nav className="grid grid-cols-3 gap-1 rounded-2xl bg-white/70 p-1 shadow-sm backdrop-blur" aria-label="Login or register">
            {PANEL_TABS.map((tab) => (
              <Link
                key={tab.key}
                href={panelHref(tab.key, params.callbackUrl)}
                scroll={false}
                aria-current={panel === tab.key ? "page" : undefined}
                className={`rounded-xl px-2 py-2 text-center text-xs font-semibold transition-colors sm:text-sm ${
                  panel === tab.key
                    ? "bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow"
                    : "text-navy-600 hover:bg-indigo-50 hover:text-navy-900"
                }`}
              >
                {tab.label}
              </Link>
            ))}
          </nav>

          <div className="text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold text-indigo-700">
              {panel === "login" ? <Users size={13} /> : <UserPlus size={13} />} {heading.badge}
            </span>
            <h1 className="mt-3 text-3xl font-bold text-navy-900">{heading.title}</h1>
            <p className="mt-1.5 text-sm text-navy-600">
              {heading.text}
              {panel === "direct" && <> Fee: ₹{amountInr}.</>}
            </p>
          </div>

          {/* Gradient border around the form */}
          <div className="rounded-3xl bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 p-[2px] shadow-2xl shadow-indigo-200">
            <div className="rounded-[22px] bg-white p-6 sm:p-8">
              {panel === "login" && <LoginForm callbackUrl={callbackUrl} />}
              {panel === "direct" && <DirectEntryForm amountInr={amountInr} />}
              {panel === "referral" && <ReferralEntryForm amountInr={amountInr} initialCode={params.ref ?? ""} />}
            </div>
          </div>

          <div className="rounded-2xl bg-white/70 p-4 text-center shadow-sm backdrop-blur">
            {panel === "login" ? (
              <p className="text-sm text-navy-600">
                New here?{" "}
                <Link href={panelHref("direct", params.callbackUrl)} scroll={false} className="font-semibold text-indigo-700 underline decoration-2 underline-offset-2">
                  Create an account
                </Link>
              </p>
            ) : (
              <p className="text-sm text-navy-600">
                Already a member?{" "}
                <Link href={panelHref("login", params.callbackUrl)} scroll={false} className="font-semibold text-indigo-700 underline decoration-2 underline-offset-2">
                  Log in
                </Link>
              </p>
            )}
            <p className="mt-1.5 text-sm text-navy-500">
              Administrator?{" "}
              <Link href="/admin-login" className="font-medium text-navy-800 underline">
                Go to Admin Login
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function FacilityCard({ facility: f }: { facility: Facility }) {
  const t = TONES[f.tone];
  const Icon = f.icon;
  const body = (
    <>
      <div className="relative">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={f.image} alt={f.title} className="aspect-[5/3] w-full object-cover transition-transform duration-300 group-hover:scale-105" />
        <span className={`absolute -bottom-5 left-4 flex h-10 w-10 items-center justify-center rounded-xl ${t.badge} text-white shadow-lg ring-4 ring-white`}>
          <Icon size={19} />
        </span>
      </div>
      <div className="px-4 pb-4 pt-7">
        <p className="font-bold text-navy-900">{f.title}</p>
        <p className="mt-1 text-xs leading-relaxed text-navy-600">{f.text}</p>
        {f.href && (
          <span className={`mt-2 inline-flex items-center gap-1 text-xs font-semibold ${t.text}`}>
            Learn more <ArrowRight size={12} className="transition-transform group-hover:translate-x-0.5" />
          </span>
        )}
      </div>
    </>
  );
  const cls = `group block overflow-hidden rounded-2xl bg-white shadow-md ring-1 ring-navy-100 transition-all hover:-translate-y-1 hover:shadow-xl ${t.ring}`;
  return f.href ? (
    <Link href={f.href} className={cls}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}
