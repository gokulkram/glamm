"use client";

import { useActionState } from "react";
import { changeOwnPassword } from "@/app/actions/profile";
import { initialProfileActionState } from "@/lib/profile-action-state";
import { Button } from "@/components/ui/button";

export function PasswordForm() {
  const [state, formAction, pending] = useActionState(changeOwnPassword, initialProfileActionState);

  return (
    <form action={formAction} className="space-y-4" key={state.status === "success" ? "done" : "form"}>
      <h2 className="text-sm font-semibold uppercase tracking-wide text-navy-500">Change password</h2>

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="currentPassword" className="block text-sm font-medium text-navy-800">
            Current password
          </label>
          <input
            id="currentPassword"
            name="currentPassword"
            type="password"
            required
            className="mt-1 w-full rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>
        <div>
          <label htmlFor="newPassword" className="block text-sm font-medium text-navy-800">
            New password
          </label>
          <input
            id="newPassword"
            name="newPassword"
            type="password"
            required
            className="mt-1 w-full rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>
        <div>
          <label htmlFor="confirmPassword" className="block text-sm font-medium text-navy-800">
            Confirm new password
          </label>
          <input
            id="confirmPassword"
            name="confirmPassword"
            type="password"
            required
            className="mt-1 w-full rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>
      </div>

      {state.status === "error" && <p className="text-sm text-red-600">{state.error}</p>}
      {state.status === "success" && <p className="text-sm text-green-700">Password changed.</p>}

      <Button type="submit" size="lg" disabled={pending}>
        {pending ? "Updating..." : "Change password"}
      </Button>
    </form>
  );
}
