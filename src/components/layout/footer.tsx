import Link from "next/link";
import { getServerSession } from "next-auth";
import {
  Trophy,
  Droplet,
  Crown,
  Newspaper,
  Images,
  ClipboardList,
  Download,
  Phone,
  LifeBuoy,
  FileText,
  ShieldCheck,
  RotateCcw,
  Scale,
  LogIn,
  UserPlus,
  Share2,
  LayoutDashboard,
  Mail,
  MapPin,
  type LucideIcon,
} from "lucide-react";
import { authOptions } from "@/lib/auth";
import { MembersOnlyLink } from "@/components/layout/members-only-link";
import { getSettingStrings, COPYRIGHT_KEYS } from "@/lib/settings";

type FooterLink = { href: string; label: string; icon: LucideIcon; membersOnly?: boolean };
type Column = { title: string; bar: string; icon: string; links: FooterLink[] };

const COLUMNS: Column[] = [
  {
    title: "Explore",
    bar: "from-emerald-400 to-teal-400",
    icon: "text-emerald-400",
    links: [
      { href: "/cricket", label: "Cricket Tournament", icon: Trophy },
      { href: "/blood-bank", label: "Blood Bank", icon: Droplet },
      { href: "/directors", label: "Directors", icon: Crown },
      { href: "/news-events", label: "News & Events", icon: Newspaper },
    ],
  },
  {
    title: "Company",
    bar: "from-sky-400 to-indigo-400",
    icon: "text-sky-400",
    links: [
      { href: "/gallery", label: "Gallery", icon: Images },
      { href: "/plan-benefits", label: "Plans", icon: ClipboardList },
      { href: "/download", label: "Download", icon: Download },
      { href: "/contact", label: "Contact Us", icon: Phone },
    ],
  },
  {
    title: "Help & Legal",
    bar: "from-amber-400 to-orange-400",
    icon: "text-amber-400",
    links: [
      { href: "/help", label: "Help Center & FAQ", icon: LifeBuoy },
      { href: "/terms", label: "Terms & Conditions", icon: FileText },
      { href: "/privacy", label: "Privacy Policy", icon: ShieldCheck },
      { href: "/refund-policy", label: "Refund & Cancellation", icon: RotateCcw },
    ],
  },
  {
    title: "Account",
    bar: "from-pink-400 to-purple-400",
    icon: "text-pink-400",
    links: [
      { href: "/login", label: "Member Login", icon: LogIn },
      { href: "/register/direct", label: "Create an Account", icon: UserPlus },
      { href: "/register/referral", label: "Join with a Referral", icon: Share2 },
      { href: "/contact#grievance-officer", label: "Grievance Officer", icon: Scale, membersOnly: true },
    ],
  },
];

export async function Footer() {
  const [session, copyright, company] = await Promise.all([
    getServerSession(authOptions).catch(() => null),
    getSettingStrings(COPYRIGHT_KEYS),
    getSettingStrings(["company_email", "company_phone", "company_address"]),
  ]);
  const dashboardHref = session?.user.role === "SUPER_ADMIN" ? "/admin" : "/dashboard";
  const owner = copyright.copyright_owner_name ?? "Digital Product Hub";

  return (
    <footer className="relative mt-auto overflow-hidden bg-navy-950 text-navy-200">
      <div className="h-1 bg-gradient-to-r from-indigo-500 via-pink-500 to-amber-400" />
      <div aria-hidden="true" className="pointer-events-none absolute -left-32 top-10 h-80 w-80 rounded-full bg-indigo-600/20 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -right-24 bottom-0 h-72 w-72 rounded-full bg-pink-600/15 blur-3xl" />

      <div className="relative w-full px-4 sm:px-6 lg:px-12">
        {/* Call to action */}
        <div className="mt-10 flex flex-col items-start justify-between gap-4 rounded-2xl bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 p-6 shadow-xl sm:flex-row sm:items-center sm:p-8">
          <div>
            <p className="text-xl font-bold text-white sm:text-2xl">
              {session ? `Welcome back, ${(session.user.name ?? "member").split(" ")[0]}!` : "Join our community today"}
            </p>
            <p className="mt-1 text-sm text-white/80">Cricket, chat, gold coins & gifts, blood donors and digital products — all in one place.</p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            {session ? (
              <Link
                href={dashboardHref}
                className="flex items-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-indigo-700 shadow hover:bg-amber-300 hover:text-amber-950"
              >
                <LayoutDashboard size={16} /> Go to Dashboard
              </Link>
            ) : (
              <>
                <Link
                  href="/register/direct"
                  className="flex items-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-indigo-700 shadow hover:bg-amber-300 hover:text-amber-950"
                >
                  <UserPlus size={16} /> Create an account
                </Link>
                <Link
                  href="/login"
                  className="flex items-center gap-1.5 rounded-xl border border-white/40 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/10"
                >
                  <LogIn size={16} /> Member login
                </Link>
              </>
            )}
          </div>
        </div>

        {/* Columns */}
        <div className="grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-[1.4fr_repeat(4,1fr)]">
          <div>
            <Link href="/" className="inline-block rounded-xl bg-white p-1.5 shadow-[0_8px_24px_rgba(0,0,0,0.45)]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/brand/logo.png" alt={owner} className="h-12 w-auto" />
            </Link>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-navy-300">
              E-books, guides, templates and digital tools — with a member community that plays, chats and grows together.
              Prices shown in INR (₹).
            </p>
            <ul className="mt-4 space-y-2 text-sm">
              {company.company_email && (
                <li>
                  <a href={`mailto:${company.company_email}`} className="flex items-center gap-2 text-navy-200 hover:text-white">
                    <Mail size={15} className="text-sky-400" /> {company.company_email}
                  </a>
                </li>
              )}
              {company.company_phone && (
                <li>
                  <a href={`tel:${company.company_phone}`} className="flex items-center gap-2 text-navy-200 hover:text-white">
                    <Phone size={15} className="text-emerald-400" /> {company.company_phone}
                  </a>
                </li>
              )}
              {company.company_address && (
                <li className="flex items-start gap-2 text-navy-300">
                  <MapPin size={15} className="mt-0.5 shrink-0 text-pink-400" /> {company.company_address}
                </li>
              )}
            </ul>
          </div>

          {COLUMNS.map((col) => (
            <div key={col.title}>
              <p className="text-sm font-bold uppercase tracking-wider text-white">{col.title}</p>
              <span className={`mt-2 block h-1 w-10 rounded-full bg-gradient-to-r ${col.bar}`} />
              <ul className="mt-4 space-y-2.5 text-sm">
                {col.links.map((l) => {
                  const Icon = l.icon;
                  const linkClass = "group flex items-center gap-2 text-navy-300 transition-colors hover:text-white";
                  const content = (
                    <>
                      <Icon size={15} className={`shrink-0 ${col.icon}`} />
                      <span className="transition-transform group-hover:translate-x-0.5">{l.label}</span>
                    </>
                  );
                  return (
                    <li key={l.label}>
                      {l.membersOnly ? (
                        <MembersOnlyLink href={l.href} loggedIn={!!session} feature={l.label} className={linkClass}>
                          {content}
                        </MembersOnlyLink>
                      ) : (
                        <Link href={l.href} className={linkClass}>
                          {content}
                        </Link>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>

      </div>

      {/* Bottom bar */}
      <div className="relative mt-8 border-t border-white/10 bg-black/20">
        <div className="flex w-full flex-col items-center justify-between gap-2 px-4 py-4 text-xs text-navy-400 sm:flex-row sm:px-6 lg:px-12">
          <p>
            © {new Date().getFullYear()} {owner}. {copyright.copyright_notice ?? "All rights reserved."}
            {copyright.copyright_contact_email && (
              <>
                {" "}
                · Copyright concerns:{" "}
                <a href={`mailto:${copyright.copyright_contact_email}`} className="underline hover:text-white">
                  {copyright.copyright_contact_email}
                </a>
              </>
            )}
          </p>
          <p className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
            <Link href="/terms" className="hover:text-white">Terms</Link>
            <span className="text-navy-700">|</span>
            <Link href="/privacy" className="hover:text-white">Privacy</Link>
            <span className="text-navy-700">|</span>
            <Link href="/refund-policy" className="hover:text-white">Refunds</Link>
            <span className="text-navy-700">|</span>
            <Link href="/help" className="hover:text-white">Help</Link>
          </p>
        </div>
      </div>
    </footer>
  );
}
