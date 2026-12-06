import Link from "next/link";
import { Droplet, Search, HeartHandshake, ShieldCheck, LogIn, HandHeart } from "lucide-react";
import { BLOOD_GROUPS, countDonors } from "@/lib/blood-bank";
import { PageHero, PageSection, SectionHeading, delay, heroPrimaryBtn } from "@/components/layout/page-hero";

export default async function PublicBloodBankPage({
  searchParams,
}: {
  searchParams: Promise<{ bloodGroup?: string; city?: string }>;
}) {
  const { bloodGroup, city } = await searchParams;
  const hasSearched = !!bloodGroup;
  const count = hasSearched ? await countDonors(bloodGroup, city ?? "") : null;

  const loginHref = `/login?callbackUrl=${encodeURIComponent(
    `/dashboard/blood-bank/find${bloodGroup ? `?bloodGroup=${bloodGroup}&location=${city ?? ""}` : ""}`,
  )}`;

  const field =
    "mt-1.5 w-full rounded-xl border border-rose-100 bg-white px-4 py-3 text-sm shadow-sm focus:border-rose-400 focus:outline-none focus:ring-4 focus:ring-rose-500/15";

  const benefits = [
    { title: "Find donors fast", text: "Search by blood group and city in seconds.", icon: Search, tile: "from-rose-500 to-red-600" },
    { title: "Request blood", text: "Logged-in members can post a request to donors.", icon: HandHeart, tile: "from-pink-500 to-fuchsia-600" },
    { title: "Become a donor", text: "List yourself and help save a life nearby.", icon: HeartHandshake, tile: "from-orange-400 to-rose-500" },
    { title: "Privacy protected", text: "Donor contact details are shown only to members.", icon: ShieldCheck, tile: "from-teal-500 to-emerald-600" },
  ];

  return (
    <>
      <PageHero
        theme="rose"
        eyebrow="Community"
        icon={Droplet}
        title="Blood"
        highlight="Bank"
        subtitle={<p>Search for available donors by blood group and city. One donation can save up to three lives.</p>}
        image="/facilities/blood-donor.svg"
        imageAlt="Blood donation illustration"
        actions={
          <Link href={loginHref} className={heroPrimaryBtn}>
            <LogIn size={16} /> Log in to request or donate
          </Link>
        }
      />

      <PageSection className="-mt-4">
        <form
          method="get"
          className="reveal mx-auto grid max-w-4xl gap-4 rounded-3xl border border-rose-100 bg-white p-6 shadow-xl sm:grid-cols-[1fr_1fr_auto] sm:items-end sm:p-8"
        >
          <div>
            <label htmlFor="bloodGroup" className="block text-sm font-semibold text-navy-800">
              Blood group needed
            </label>
            <select id="bloodGroup" name="bloodGroup" required defaultValue={bloodGroup ?? ""} className={field}>
              <option value="" disabled>
                Select...
              </option>
              {BLOOD_GROUPS.map((bg) => (
                <option key={bg} value={bg}>
                  {bg}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="city" className="block text-sm font-semibold text-navy-800">
              City
            </label>
            <input id="city" name="city" placeholder="e.g. Mumbai" defaultValue={city ?? ""} className={field} />
          </div>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-rose-500 to-red-600 px-6 py-3 text-sm font-bold text-white shadow-lg transition-all hover:-translate-y-0.5 hover:shadow-xl"
          >
            <Search size={16} /> Search donors
          </button>
        </form>

        {hasSearched && (
          <div className="animate-scale-in mx-auto mt-6 flex max-w-4xl items-center gap-5 rounded-3xl bg-gradient-to-r from-rose-50 to-pink-50 p-6 ring-1 ring-rose-100">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-rose-500 to-red-600 text-2xl font-black text-white shadow-lg">
              {count}
            </div>
            <div>
              <h2 className="text-lg font-bold text-navy-900">
                donor{count === 1 ? "" : "s"} available for {bloodGroup}
                {city ? ` in ${city}` : ""}
              </h2>
              <p className="mt-1 text-sm text-navy-600">
                Donor names and contact details are only shown to logged-in members, to protect their privacy.{" "}
                <Link href={loginHref} className="font-semibold text-rose-700 underline">
                  Log in to see them
                </Link>
              </p>
            </div>
          </div>
        )}

        <div className="mx-auto mt-8 flex max-w-4xl flex-wrap justify-center gap-2">
          {BLOOD_GROUPS.map((bg, i) => (
            <Link
              key={bg}
              href={`/blood-bank?bloodGroup=${encodeURIComponent(bg)}${city ? `&city=${encodeURIComponent(city)}` : ""}`}
              style={delay(i * 50)}
              className={`reveal flex h-14 w-14 items-center justify-center rounded-2xl text-sm font-extrabold shadow-sm transition-all hover:-translate-y-1 hover:shadow-lg ${
                bloodGroup === bg ? "bg-gradient-to-br from-rose-500 to-red-600 text-white" : "bg-white text-rose-600 ring-1 ring-rose-100"
              }`}
            >
              {bg}
            </Link>
          ))}
        </div>
      </PageSection>

      <PageSection className="pt-0">
        <SectionHeading eyebrow="Why it matters" title="A community that saves lives" />
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {benefits.map((b, i) => {
            const Icon = b.icon;
            return (
              <div key={b.title} style={delay(i * 110)} className="reveal card-hover rounded-3xl border border-navy-100 bg-white p-6 shadow-sm">
                <div className={`flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br ${b.tile} text-white shadow-lg`}>
                  <Icon size={26} />
                </div>
                <h3 className="mt-5 text-lg font-bold text-navy-900">{b.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-navy-600">{b.text}</p>
              </div>
            );
          })}
        </div>
      </PageSection>
    </>
  );
}
