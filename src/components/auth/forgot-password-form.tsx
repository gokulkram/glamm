"use client";

import { useActionState } from "react";
import Link from "next/link";
import { resetPasswordToDefault } from "@/app/actions/password-reset";
import { initialResetPasswordState } from "@/lib/reset-password-action-state";
import { Button } from "@/components/ui/button";
import { DEFAULT_RESET_PASSWORD } from "@/lib/password-defaults";

export function ForgotPasswordForm() {
  const [state, formAction, pending] = useActionState(resetPasswordToDefault, initialResetPasswordState);

  if (state.status === "success") {
    return (
      <div className="space-y-4 text-center">
        <p className="text-sm text-navy-700">
          Your password has been reset to the default:{" "}
          <span className="font-mono font-semibold text-navy-900">{DEFAULT_RESET_PASSWORD}</span>
        </p>
        <p className="text-sm text-navy-600">
          Log in with it, then change it from{" "}
          <span className="font-medium">My Profile → Change password</span>.
        </p>
        <Link href="/login">
          <Button className="w-full">Go to login</Button>
        </Link>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-4">
      <div>
        <label htmlFor="email" className="block text-sm font-medium text-navy-800">
          Your registered email address
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
          className="mt-1 w-full rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />
      </div>

      {state.status === "error" && <p className="text-sm text-red-600">{state.error}</p>}

      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "Resetting..." : "Reset my password"}
      </Button>
    </form>
  );
}
