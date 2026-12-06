import Link from "next/link";
import { getServerSession } from "next-auth";
import { Download, ShoppingBag, LogIn, ArrowRight, UserPlus, CreditCard, FileDown, Info } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getPlans } from "@/lib/plans";
import { getChatContacts } from "@/lib/chat";
import { MemberPageShell } from "@/components/dashboard/member-page-shell";
import { PageHero, PageSection, SectionHeading, delay, heroPrimaryBtn, heroSecondaryBtn } from "@/components/layout/page-hero";

const STEPS = [
  { title: "Register", text: "Create your free member account.", icon: UserPlus, tile: "from-indigo-500 to-violet-500" },
  { title: "Choose a product", text: "Browse e-books, guides, templates and tools.", icon: ShoppingBag, tile: "from-pink-500 to-rose-500" },
  { title: "Pay securely", text: "Complete your purchase in INR (₹).", icon: CreditCard, tile: "from-amber-400 to-orange-500" },
  { title: "Download", text: "Your link appears on the order page right after payment.", icon: FileDown, tile: "from-teal-500 to-emerald-500" },
];

export default async function DownloadPage() {
  const session = await getServerSession(authOptions);
  const plans = await getPlans();
  const loggedIn = !!session && session.user.role !== "SUPER_ADMIN";
  const isMember = session?.user.role === "MEMBER";

  const [treePlacement, teamContacts] = loggedIn
    ? await Promise.all([
        isMember ? prisma.treePlacement.findUnique({ where: { userId: session.user.id } }) : null,
        isMember ? getChatContacts(session.user.id) : [],
      ])
    : [null, []];

  const body = (
    <>
      <PageSection>
        <SectionHeading eyebrow="How it works" title="Four steps to your downloads" />
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s, i) => {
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

        <div className="reveal mt-8 flex gap-4 rounded-3xl border border-teal-200 bg-gradient-to-br from-teal-50 to-cyan-50 p-6 text-sm text-navy-700">
          <Info size={22} className="mt-0.5 shrink-0 text-teal-600" />
          {loggedIn ? (
            <p>
              Open <span className="font-semibold text-navy-900">Dashboard → My Downloads</span> to see every product you can
              download and how many downloads you have left.
            </p>
          ) : (
            <p>
              Already purchased? Log in and open your order from{" "}
              <span className="font-semibold text-navy-900">Dashboard → My Profile</span> or your order confirmation link to
              re-download within your allowed download limit.
            </p>
          )}
        </div>
      </PageSection>

      {plans.length > 0 && (
        <PageSection className="pt-0">
          <SectionHeading eyebrow="Plans" title="Business Plan" />
          <div className="mt-10 grid gap-6 sm:grid-cols-2">
            {plans.map((plan, i) => (
              <a
                key={plan.id}
                href={plan.imageUrl}
                target="_blank"
                rel="noreferrer"
                style={delay(i * 120)}
                className="reveal group block overflow-hidden rounded-3xl border border-navy-100 bg-white shadow-sm transition-all hover:-translate-y-1 hover:shadow-xl"
              >
                <div className="overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={plan.imageUrl}
                    alt={plan.title ?? "Plan"}
                    className="h-72 w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <p className="flex items-center justify-between p-4 font-semibold text-navy-900">
                  {plan.title ?? "View plan"}
                  <ArrowRight size={16} className="text-navy-400 transition-transform group-hover:translate-x-1 group-hover:text-teal-600" />
                </p>
              </a>
            ))}
          </div>
        </PageSection>
      )}
    </>
  );

  const hero = (
    <PageHero
      theme="teal"
      eyebrow="Downloads"
      icon={Download}
      title="Download your"
      highlight="products"
      subtitle={
        <p>
          Every digital product — e-books, guides, templates, and tools — is unlocked for download after you register and
          complete your purchase.
        </p>
      }
      image="/facilities/download.svg"
      imageAlt="Files downloading to a laptop"
      actions={
        <>
          <Link href="/products" className={heroPrimaryBtn}>
            <ShoppingBag size={16} /> Browse products
          </Link>
          {loggedIn ? (
            <Link href="/dashboard/my-downloads" className={heroSecondaryBtn}>
              Go to your downloads <ArrowRight size={16} />
            </Link>
          ) : (
            <Link href="/login" className={heroSecondaryBtn}>
              <LogIn size={16} /> Log in to your downloads
            </Link>
          )}
        </>
      }
    />
  );

  if (!loggedIn || !session) {
    return (
      <>
        {hero}
        {body}
      </>
    );
  }

  return (
    <MemberPageShell
      name={session.user.name}
      memberId={session.user.memberId}
      isMember={isMember}
      level={treePlacement?.level ?? null}
      teamContacts={teamContacts}
    >
      <div className="overflow-hidden rounded-3xl">{hero}</div>
      {body}
    </MemberPageShell>
  );
}
