"use client";

import { useActionState, useEffect, useState } from "react";
import { UserPlus, X } from "lucide-react";
import { addCricketTeamMemberAction } from "@/app/actions/cricket";
import { initialAddMemberActionState } from "@/lib/cricket-action-state";
import { PLAYING_ROLES } from "@/lib/cricket";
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

export function AddTeamMemberForm() {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(addCricketTeamMemberAction, initialAddMemberActionState);
  const [dateOfBirth, setDateOfBirth] = useState("");
  const age = dateOfBirth ? calculateAge(dateOfBirth) : null;

  useEffect(() => {
    if (state.status !== "success") return;
    const timer = setTimeout(() => setOpen(false), 1500);
    return () => clearTimeout(timer);
  }, [state.status]);

  if (!open) {
    return (
      <Button variant="secondary" className="mt-4" onClick={() => setOpen(true)}>
        <UserPlus size={15} className="mr-1.5" />
        Add Team Member
      </Button>
    );
  }

  const fieldErrors = state.status === "error" ? state.fieldErrors : undefined;
  const values = state.status === "error" ? state.values : undefined;
  const formKey = state.status === "error" ? state.submissionId ?? "error" : "initial";

  return (
    <div className="mt-4 rounded-2xl border border-navy-100 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-navy-900">Add a substitute player</h3>
        <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="text-navy-400 hover:text-navy-700">
          <X size={16} />
        </button>
      </div>

      {state.status === "success" ? (
        <p className="mt-3 text-sm font-medium text-green-700">Player added to your roster.</p>
      ) : (
        <form key={formKey} action={formAction} className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <TextField label="Full name" name="name" defaultValue={values?.name} errors={fieldErrors?.name} />
          <TextField
            label="Nickname (optional)"
            name="nickname"
            required={false}
            defaultValue={values?.nickname}
            errors={fieldErrors?.nickname}
          />
          <TextField label="City" name="city" defaultValue={values?.city} errors={fieldErrors?.city} />

          <div>
            <label htmlFor="dateOfBirth" className="block text-sm font-medium text-navy-800">
              Date of birth
            </label>
            <input
              id="dateOfBirth"
              name="dateOfBirth"
              type="date"
              required
              value={dateOfBirth}
              onChange={(e) => setDateOfBirth(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
            <p className="mt-1 text-xs text-navy-500">Age: {age ?? "—"}</p>
            <FieldError messages={fieldErrors?.dateOfBirth} />
          </div>

          <TextField
            label="Mobile number"
            name="mobile"
            inputMode="numeric"
            placeholder="98XXXXXXXX"
            defaultValue={values?.mobile}
            errors={fieldErrors?.mobile}
          />

          <div>
            <label htmlFor="role" className="block text-sm font-medium text-navy-800">
              Playing role
            </label>
            <select
              id="role"
              name="role"
              required
              defaultValue={values?.role ?? ""}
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
            <FieldError messages={fieldErrors?.role} />
          </div>

          <FileField label="Player photo" name="photo" accept="image/jpeg,image/png,image/webp" errors={fieldErrors?.photo} />
          <FileField
            label="Player ID proof"
            name="idProof"
            accept="image/jpeg,image/png,image/webp,application/pdf"
            errors={fieldErrors?.idProof}
          />

          {state.status === "error" && !fieldErrors && (
            <p className="text-sm text-red-600 sm:col-span-2 lg:col-span-3">{state.error}</p>
          )}

          <div className="flex gap-2 sm:col-span-2 lg:col-span-3">
            <Button type="submit" disabled={pending}>
              {pending ? "Adding..." : "Add player"}
            </Button>
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
