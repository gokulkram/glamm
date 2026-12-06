import Link from "next/link";
import { ShieldCheck, Users, ArrowRight } from "lucide-react";

export default function HomePage() {
  return (
    <section className="relative isolate flex min-h-screen flex-col items-center justify-center overflow-hidden px-4 py-16 sm:px-6">
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_80%_60%_at_50%_-10%,rgba(79,70,229,0.12),transparent)]"
      />
      <div
        aria-hidden="true"
        className="absolute -left-24 top-1/3 -z-10 h-72 w-72 rounded-full bg-gold-200/30 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="absolute -right-24 bottom-1/4 -z-10 h-72 w-72 rounded-full bg-indigo-200/30 blur-3xl"
      />

      <div className="mx-auto w-full max-w-3xl text-center animate-slide-up">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/logo.png" alt="Digital Product Hub" className="mx-auto h-24 w-auto rounded-xl shadow-[0_8px_24px_rgba(15,23,42,0.25)]" />
        <h1 className="text-gradient mt-4 text-4xl font-bold tracking-tight sm:text-5xl">
          Welcome
        </h1>
        <p className="mx-auto mt-3 max-w-md text-navy-600">
          Choose how you&apos;d like to sign in.
        </p>
      </div>

      <div className="mx-auto mt-10 grid w-full max-w-3xl gap-6 sm:grid-cols-2">
        <HomeLoginButton
          href="/admin-login"
          icon={ShieldCheck}
          label="Admin"
          description="Manage members, products, and payments."
          accent="gold"
        />
        <HomeLoginButton
          href="/login"
          icon={Users}
          label="User"
          description="View orders, downloads, and your tree."
          accent="navy"
        />
      </div>

      <p className="mt-6 text-center text-sm text-navy-600">
        New here?{" "}
        <Link href="/register/direct" className="font-medium text-navy-900 underline">
          Create an account
        </Link>
      </p>
    </section>
  );
}

function HomeLoginButton({
  href,
  icon: Icon,
  label,
  description,
  accent,
}: {
  href: string;
  icon: typeof ShieldCheck;
  label: string;
  description: string;
  accent: "navy" | "gold";
}) {
  const iconWrap =
    accent === "gold"
      ? "bg-gradient-to-br from-gold-300 to-gold-500 text-navy-900"
      : "bg-gradient-to-br from-navy-800 to-indigo-700 text-white";
  const topBar = accent === "gold" ? "from-gold-400 to-gold-600" : "from-navy-800 to-indigo-600";

  return (
    <Link
      href={href}
      className="card-hover animate-scale-in group overflow-hidden rounded-2xl border border-navy-100 bg-white text-left shadow-premium"
    >
      <div className={`h-1.5 w-full bg-gradient-to-r ${topBar}`} />
      <div className="p-6">
        <div className={`inline-flex h-12 w-12 items-center justify-center rounded-xl shadow-sm ${iconWrap}`}>
          <Icon size={24} />
        </div>
        <h2 className="mt-4 text-lg font-semibold text-navy-900">{label}</h2>
        <p className="mt-1 text-sm text-navy-600">{description}</p>
        <span className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-navy-800 transition-transform group-hover:translate-x-1">
          Continue
          <ArrowRight size={15} />
        </span>
      </div>
    </Link>
  );
}
