"use client";

import { useState } from "react";
import { useActionState } from "react";
import { UserPlus } from "lucide-react";
import { registerCricketTeamAction } from "@/app/actions/cricket";
import { initialCricketActionState } from "@/lib/cricket-action-state";
import { SQUAD_SIZE, PLAYING_ROLES } from "@/lib/cricket";
import { Button } from "@/components/ui/button";
import { TextField, FileField, FieldError } from "@/components/cricket/cricket-form-fields";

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
  const [open, setOpen] = useState(false);

  if (!open && state.status === "idle") {
    return (
      <div className="rounded-2xl border border-dashed border-navy-200 bg-white p-8 text-center">
        <p className="text-sm text-navy-600">Ready to enter the tournament? Register your 15-member squad.</p>
        <Button size="lg" className="mt-4" onClick={() => setOpen(true)}>
          <UserPlus size={16} className="mr-1.5" />
          Add Team
        </Button>
      </div>
    );
  }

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
      {state.status === "error" && (
        <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          Please re-select any files below — they aren&apos;t kept after a validation error.
        </p>
      )}

      <div className="rounded-2xl border border-navy-100 bg-white p-5 shadow-sm">
        <h3 className="text-sm font-semibold text-navy-900">Manager, captain &amp; vice-captain</h3>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <TextField label="Manager name" name="managerName" defaultValue={values?.managerName} errors={fieldErrors?.managerName} />
          <TextField
            label="Manager mobile"
            name="managerMobile"
            inputMode="numeric"
            defaultValue={values?.managerMobile}
            errors={fieldErrors?.managerMobile}
          />
          <TextField label="Captain name" name="captainName" defaultValue={values?.captainName} errors={fieldErrors?.captainName} />
          <TextField
            label="Captain mobile"
            name="captainMobile"
            inputMode="numeric"
            defaultValue={values?.captainMobile}
            errors={fieldErrors?.captainMobile}
          />
          <TextField
            label="Vice-captain name"
            name="viceCaptainName"
            defaultValue={values?.viceCaptainName}
            errors={fieldErrors?.viceCaptainName}
          />
          <TextField
            label="Vice-captain mobile"
            name="viceCaptainMobile"
            inputMode="numeric"
            defaultValue={values?.viceCaptainMobile}
            errors={fieldErrors?.viceCaptainMobile}
          />
        </div>
      </div>

      <div className="rounded-2xl border border-navy-100 bg-white p-5 shadow-sm">
        <h3 className="text-sm font-semibold text-navy-900">Team details</h3>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <TextField label="Team name" name="teamName" defaultValue={values?.teamName} errors={fieldErrors?.teamName} />
          <FileField label="Team logo" name="logo" errors={fieldErrors?.logo} />
          <TextField label="Team owner name" name="ownerName" defaultValue={values?.ownerName} errors={fieldErrors?.ownerName} />
        </div>
      </div>

      <div className="space-y-4">
        {Array.from({ length: SQUAD_SIZE }, (_, i) => i + 1).map((n) => (
          <PlayerCard key={n} index={n} values={values} fieldErrors={fieldErrors} />
        ))}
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

function PlayerCard({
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
  const playerErrors = fieldErrors?.[`player_${n}`];

  return (
    <div className="rounded-2xl border border-navy-100 bg-white p-5 shadow-sm">
      <h3 className="text-sm font-semibold text-navy-900">Player {n}</h3>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <TextField
          label="Full name"
          name={`name_${n}`}
          defaultValue={values?.[`name_${n}`]}
          placeholder="Full name"
        />
        <TextField
          label="Nickname (optional)"
          name={`nickname_${n}`}
          defaultValue={values?.[`nickname_${n}`]}
          placeholder="Optional"
          required={false}
        />
        <TextField label="City" name={`city_${n}`} defaultValue={values?.[`city_${n}`]} placeholder="City" />

        <div>
          <label htmlFor={`dateOfBirth_${n}`} className="block text-sm font-medium text-navy-800">
            Date of birth
          </label>
          <input
            id={`dateOfBirth_${n}`}
            name={`dateOfBirth_${n}`}
            type="date"
            required
            value={dateOfBirth}
            onChange={(e) => setDateOfBirth(e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
          <p className="mt-1 text-xs text-navy-500">Age: {age ?? "—"}</p>
        </div>

        <TextField
          label="Mobile number"
          name={`mobile_${n}`}
          inputMode="numeric"
          placeholder="98XXXXXXXX"
          defaultValue={values?.[`mobile_${n}`]}
        />

        <div>
          <label htmlFor={`role_${n}`} className="block text-sm font-medium text-navy-800">
            Playing role
          </label>
          <select
            id={`role_${n}`}
            name={`role_${n}`}
            required
            defaultValue={values?.[`role_${n}`] ?? ""}
            className="mt-1.5 w-full rounded-lg border border-navy-200 bg-white px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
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
        </div>

        <FileField label="Player photo" name={`photo_${n}`} accept="image/jpeg,image/png,image/webp" />
        <FileField label="Player ID proof" name={`idProof_${n}`} accept="image/jpeg,image/png,image/webp,application/pdf" />
      </div>
      <FieldError messages={playerErrors} />
    </div>
  );
}

