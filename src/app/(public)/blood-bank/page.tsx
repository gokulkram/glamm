import Link from "next/link";
import { Droplet } from "lucide-react";
import { BLOOD_GROUPS, countDonors } from "@/lib/blood-bank";

export default async function PublicBloodBankPage({
  searchParams,
}: {
  searchParams: Promise<{ bloodGroup?: string; city?: string }>;
}) {
  const { bloodGroup, city } = await searchParams;
  const hasSearched = !!bloodGroup;
  const count = hasSearched ? await countDonors(bloodGroup, city ?? "") : null;

  return (
    <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
      <div className="text-center">
        <span className="rounded-full bg-navy-900/5 px-4 py-1 text-xs font-semibold uppercase tracking-wide text-navy-600">
          Community
        </span>
        <h1 className="text-gradient mt-4 text-3xl font-bold tracking-tight sm:text-4xl">Blood Bank</h1>
        <p className="mx-auto mt-3 max-w-xl text-navy-600">
          Search for available donors by blood group and city.
        </p>
      </div>

      <form method="get" className="mt-10 flex flex-wrap items-end justify-center gap-3">
        <div>
          <label htmlFor="bloodGroup" className="block text-sm font-medium text-navy-800">
            Blood group needed
          </label>
          <select
            id="bloodGroup"
            name="bloodGroup"
            required
            defaultValue={bloodGroup ?? ""}
            className="mt-1 w-40 rounded-lg border border-navy-200 bg-white px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          >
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
          <label htmlFor="city" className="block text-sm font-medium text-navy-800">
            City
          </label>
          <input
            id="city"
            name="city"
            placeholder="e.g. Mumbai"
            defaultValue={city ?? ""}
            className="mt-1 w-48 rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>
        <button
          type="submit"
          className="rounded-lg bg-navy-900 px-4 py-2 text-sm font-medium text-white hover:bg-navy-800"
        >
          Search
        </button>
      </form>

      {hasSearched && (
        <div className="mt-8 flex items-start gap-3 rounded-xl border border-navy-100 bg-white p-5 shadow-sm">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-600">
            <Droplet size={18} />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-navy-900">
              {count} donor{count === 1 ? "" : "s"} available for {bloodGroup}
              {city ? ` in ${city}` : ""}
            </h2>
            <p className="mt-1 text-sm text-navy-600">
              Donor names and contact details are only shown to logged-in members, to protect their
              privacy.
            </p>
          </div>
        </div>
      )}

      <div className="mt-10 rounded-xl border border-navy-100 bg-navy-50 p-5 text-center text-sm text-navy-700">
        <Link
          href={`/login?callbackUrl=${encodeURIComponent(
            `/dashboard/blood-bank/find${bloodGroup ? `?bloodGroup=${bloodGroup}&location=${city ?? ""}` : ""}`,
          )}`}
          className="font-medium text-navy-900 underline"
        >
          Log in to see donor contact details, request blood, or list yourself as a donor
        </Link>
      </div>
    </div>
  );
}
