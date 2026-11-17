import Link from "next/link";
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";

export default function ForgotPasswordPage() {
  return (
    <div className="relative isolate flex min-h-[calc(100vh-8rem)] items-center justify-center overflow-hidden px-4 py-16 sm:px-6">
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_80%_60%_at_50%_-10%,rgba(79,70,229,0.1),transparent)]"
      />
      <div className="mx-auto flex w-full max-w-md flex-col gap-6 animate-slide-up">
        <div className="text-center">
          <h1 className="text-2xl font-semibold text-navy-900">Reset your password</h1>
          <p className="mt-2 text-sm text-navy-600">
            Enter your registered email and we&apos;ll reset your password to the default so you
            can log back in.
          </p>
        </div>

        <div className="overflow-hidden rounded-2xl border border-navy-100 bg-white shadow-premium">
          <div className="h-1.5 w-full bg-gradient-to-r from-navy-800 to-indigo-600" />
          <div className="p-6">
            <ForgotPasswordForm />
          </div>
        </div>

        <p className="text-center text-sm text-navy-600">
          <Link href="/login" className="font-medium text-navy-900 underline">
            Back to login
          </Link>
        </p>
      </div>
    </div>
  );
}
