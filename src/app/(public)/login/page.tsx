import Link from "next/link";
import { BookOpen, Users, ShieldCheck } from "lucide-react";
import { LoginForm } from "@/components/auth/login-form";
import { COMPANY_NAME } from "@/lib/company";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string }>;
}) {
  const params = await searchParams;
  const callbackUrl = params.callbackUrl ?? "/dashboard";

  return (
    <div className="relative isolate overflow-hidden px-4 py-16 sm:px-6">
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_80%_60%_at_50%_-10%,rgba(79,70,229,0.1),transparent)]"
      />

      <div className="mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-2">
        <div className="hidden animate-slide-up lg:block">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/logo.png" alt={COMPANY_NAME} className="h-16 w-auto" />
          <h2 className="text-gradient mt-6 text-3xl font-bold tracking-tight">
            Welcome back to {COMPANY_NAME}
          </h2>
          <p className="mt-3 max-w-md text-navy-600">
            A digital products marketplace — e-books, guides, templates, and tools — with a
            member community you can track and grow with.
          </p>

          <div className="mt-8 space-y-4">
            <FeatureRow icon={BookOpen} color="blue" title="Digital products">
              A growing catalogue of e-books, guides, templates, and tools, available to
              download after registration.
            </FeatureRow>
            <FeatureRow icon={Users} color="teal" title="Member community">
              Register directly or through a friend&apos;s referral, track your own position,
              and connect with your team.
            </FeatureRow>
            <FeatureRow icon={ShieldCheck} color="purple" title="Compliance first">
              Any referral-linked reward is disabled pending documented legal review under
              applicable regulations.
            </FeatureRow>
          </div>
        </div>

        <div className="mx-auto flex w-full max-w-md flex-col gap-6 animate-slide-up lg:ml-auto lg:mr-0">
          <div className="text-center">
            <h1 className="text-2xl font-semibold text-navy-900">Member Login</h1>
            <p className="mt-2 text-sm text-navy-600">
              Use the email and password from your registration.
            </p>
          </div>

          <div className="overflow-hidden rounded-2xl border border-navy-100 bg-white shadow-premium">
            <div className="h-1.5 w-full bg-gradient-to-r from-navy-800 to-indigo-600" />
            <div className="p-6">
              <LoginForm callbackUrl={callbackUrl} />
            </div>
          </div>

          <p className="text-center text-sm text-navy-600">
            New here?{" "}
            <Link href="/register/direct" className="font-medium text-navy-900 underline">
              Create an account
            </Link>
          </p>
          <p className="text-center text-sm text-navy-500">
            Administrator?{" "}
            <Link href="/admin-login" className="font-medium text-navy-900 underline">
              Go to Admin Login
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

const FEATURE_COLORS = {
  blue: "bg-blue-100 text-blue-600",
  teal: "bg-teal-100 text-teal-600",
  purple: "bg-purple-100 text-purple-600",
} as const;

function FeatureRow({
  icon: Icon,
  color,
  title,
  children,
}: {
  icon: typeof BookOpen;
  color: keyof typeof FEATURE_COLORS;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-start gap-3">
      <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${FEATURE_COLORS[color]}`}>
        <Icon size={18} />
      </div>
      <div>
        <p className="text-sm font-semibold text-navy-900">{title}</p>
        <p className="mt-0.5 text-sm text-navy-500">{children}</p>
      </div>
    </div>
  );
}
