import Link from "next/link";
import { LoginForm } from "@/components/auth/login-form";

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string }>;
}) {
  const params = await searchParams;
  const callbackUrl = params.callbackUrl ?? "/admin";

  return (
    <div className="relative isolate flex min-h-screen items-center justify-center overflow-hidden px-4 py-16 sm:px-6">
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_80%_60%_at_50%_-10%,rgba(223,169,50,0.12),transparent)]"
      />
      <div className="mx-auto flex w-full max-w-md flex-col gap-6 animate-slide-up">
        <div className="text-center">
          <h1 className="text-2xl font-semibold text-navy-900">Admin Login</h1>
          <p className="mt-2 text-sm text-navy-600">
            Sign in with your administrator email and password.
          </p>
        </div>

        <div className="overflow-hidden rounded-2xl border border-navy-100 bg-white shadow-premium">
          <div className="h-1.5 w-full bg-gradient-to-r from-gold-400 to-gold-600" />
          <div className="p-6">
            <LoginForm callbackUrl={callbackUrl} usernameLabel="Username" />
          </div>
        </div>

        <p className="text-center text-sm text-navy-500">
          Not an administrator?{" "}
          <Link href="/login" className="font-medium text-navy-900 underline">
            Go to Member Login
          </Link>
        </p>
      </div>
    </div>
  );
}
