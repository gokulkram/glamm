"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { signIn } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { JUST_LOGGED_IN_KEY } from "@/components/admin/admin-login-notice";

export function LoginForm({
  callbackUrl,
  usernameLabel = "Username, Member ID, Email, or Mobile Number",
}: {
  callbackUrl: string;
  usernameLabel?: string;
}) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    const result = await signIn("credentials", {
      email,
      password,
      redirect: false,
    });

    setSubmitting(false);

    if (!result || result.error) {
      setError("Invalid login or password.");
      return;
    }

    // Lets the admin panel show its "needs your attention" pop-up once after login.
    try {
      sessionStorage.setItem(JUST_LOGGED_IN_KEY, "1");
    } catch {
      // Storage blocked — the pop-up just won't show.
    }
    router.push(callbackUrl);
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label htmlFor="email" className="block text-sm font-medium text-navy-800">
          {usernameLabel}
        </label>
        <input
          id="email"
          type="text"
          required
          autoComplete="username"
          placeholder="DPH123456 / name@example.com / 98XXXXXXXX"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="mt-1 w-full rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />
      </div>

      <div>
        <div className="flex items-center justify-between">
          <label htmlFor="password" className="block text-sm font-medium text-navy-800">
            Password
          </label>
          <Link href="/forgot-password" className="text-xs font-medium text-navy-600 underline">
            Forgot password?
          </Link>
        </div>
        <input
          id="password"
          type="password"
          required
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="mt-1 w-full rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <Button type="submit" className="w-full" disabled={submitting}>
        {submitting ? "Signing in..." : "Log in"}
      </Button>
    </form>
  );
}
