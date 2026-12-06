"use client";

import { useState } from "react";
import { useActionState } from "react";
import { registerCricketTeamAction } from "@/app/actions/cricket";
import { initialCricketActionState } from "@/lib/cricket-action-state";
import { SQUAD_SIZE, PLAYING_ROLES } from "@/lib/cricket";
import { Button } from "@/components/ui/button";

// Local copy of the age calculation — src/lib/cricket.ts imports the Prisma
// client, which can't be bundled into client components.
function calculateAge(dateOfBirth: string): number | null {
  const dob = new Date(dateOfBirth);
  if (Number.isNaN(dob.getTime())) return null;
  const today = new Date();
  let age = today.getFullYear() - dob.getFullYear();
  const beforeBirthdayThisYear =
    today.getMonth() < dob.getMonth() || (today.getMonth() === dob.getMonth() && today.getDate() < dob.getDate());
  if (beforeBirthdayThisYear) age--;
  return age >= 0 ? age : null;
}

export function CricketTeamForm() {
  const [state, formAction, pending] = useActionState(registerCricketTeamAction, initialCricketActionState);

  if (state.status === "success") {
    return (
      <div className="rounded-2xl border border-green-200 bg-green-50 p-6 text-center">
        <p className="text-lg font-semibold text-green-800">Team registered!</p>
        <p className="mt-1 text-sm text-green-700">{state.teamName} is entered into the tournament.</p>
        <p className="mt-4 text-xs font-medium uppercase tracking-wide text-green-700">Your team code</p>
        <p className="mt-1 font-mono text-2xl font-bold text-green-900">{state.teamCode}</p>
        <p className="mt-3 text-xs text-green-700">Save this code — you&apos;ll need it to check your team in on match day.</p>
      </div>
    );
  }

  const fieldErrors = state.status === "error" ? state.fieldErrors : undefined;
  const values = state.status === "error" ? state.values : undefined;
  const formKey = state.status === "error" ? state.submissionId ?? "error" : "initial";

  return (
    <form key={formKey} action={formAction} className="space-y-6">
      <div className="max-w-sm">
        <label htmlFor="teamName" className="block text-sm font-medium text-navy-800">
          Team name
        </label>
        <input
          id="teamName"
          name="teamName"
          required
          defaultValue={values?.teamName ?? ""}
          className="mt-1 w-full rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />
        <FieldError messages={fieldErrors?.teamName} />
      </div>

      <div className="overflow-x-auto rounded-xl border border-navy-100">
        <table className="w-full min-w-[920px] text-sm">
          <thead className="bg-navy-50 text-left text-navy-500">
            <tr>
              <th className="px-3 py-2 font-medium">#</th>
              <th className="px-3 py-2 font-medium">Player name*</th>
              <th className="px-3 py-2 font-medium">Nickname</th>
              <th className="px-3 py-2 font-medium">City*</th>
              <th className="px-3 py-2 font-medium">Date of Birth*</th>
              <th className="px-3 py-2 font-medium">Age</th>
              <th className="px-3 py-2 font-medium">Mobile number*</th>
              <th className="px-3 py-2 font-medium">Playing role</th>
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: SQUAD_SIZE }, (_, i) => i + 1).map((n) => (
              <PlayerRow key={n} index={n} values={values} fieldErrors={fieldErrors} />
            ))}
          </tbody>
        </table>
      </div>

      {state.status === "error" && !fieldErrors && <p className="text-sm text-red-600">{state.error}</p>}
      {state.status === "error" && fieldErrors && (
        <p className="text-sm text-red-600">Please fix the highlighted fields above.</p>
      )}

      <Button type="submit" size="lg" disabled={pending}>
        {pending ? "Registering team..." : "Register team"}
      </Button>
    </form>
  );
}

function PlayerRow({
  index: n,
  values,
  fieldErrors,
}: {
  index: number;
  values?: Record<string, string>;
  fieldErrors?: Record<string, string[]>;
}) {
  const [dateOfBirth, setDateOfBirth] = useState(values?.[`dateOfBirth_${n}`] ?? "");
  const age = dateOfBirth ? calculateAge(dateOfBirth) : null;

  return (
    <tr className="border-t border-navy-100 align-top">
      <td className="px-3 py-2 font-medium text-navy-500">{n}</td>
      <td className="px-3 py-2">
        <input
          name={`name_${n}`}
          required
          placeholder="Full name"
          defaultValue={values?.[`name_${n}`] ?? ""}
          className="w-full rounded-lg border border-navy-200 px-2.5 py-1.5 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />
        <FieldError messages={fieldErrors?.[`player_${n}`]} />
      </td>
      <td className="px-3 py-2">
        <input
          name={`nickname_${n}`}
          placeholder="Optional"
          defaultValue={values?.[`nickname_${n}`] ?? ""}
          className="w-28 rounded-lg border border-navy-200 px-2.5 py-1.5 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />
      </td>
      <td className="px-3 py-2">
        <input
          name={`city_${n}`}
          required
          placeholder="City"
          defaultValue={values?.[`city_${n}`] ?? ""}
          className="w-28 rounded-lg border border-navy-200 px-2.5 py-1.5 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />
      </td>
      <td className="px-3 py-2">
        <input
          name={`dateOfBirth_${n}`}
          type="date"
          required
          value={dateOfBirth}
          onChange={(e) => setDateOfBirth(e.target.value)}
          className="w-40 rounded-lg border border-navy-200 px-2.5 py-1.5 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />
      </td>
      <td className="px-3 py-2 text-navy-700">{age ?? "—"}</td>
      <td className="px-3 py-2">
        <input
          name={`mobile_${n}`}
          inputMode="numeric"
          placeholder="98XXXXXXXX"
          required
          defaultValue={values?.[`mobile_${n}`] ?? ""}
          className="w-36 rounded-lg border border-navy-200 px-2.5 py-1.5 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />
      </td>
      <td className="px-3 py-2">
        <select
          name={`role_${n}`}
          required
          defaultValue={values?.[`role_${n}`] ?? ""}
          className="w-40 rounded-lg border border-navy-200 bg-white px-2.5 py-1.5 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        >
          <option value="" disabled>
            Select...
          </option>
          {PLAYING_ROLES.map((role) => (
            <option key={role} value={role}>
              {role}
            </option>
          ))}
        </select>
      </td>
    </tr>
  );
}

function FieldError({ messages }: { messages?: string[] }) {
  if (!messages?.length) return null;
  return (
    <p className="mt-1 text-xs text-red-600">
      {messages.map((m) => (
        <span key={m} className="block">
          {m}
        </span>
      ))}
    </p>
  );
}
