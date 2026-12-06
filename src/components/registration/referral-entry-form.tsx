"use client";

import { useActionState, useState } from "react";
import { registerReferralEntry } from "@/app/actions/registration";
import { initialActionState } from "@/lib/registration/types";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/registration/field-error";
import { PhotoUploadField } from "@/components/registration/photo-upload-field";
import { DateOfBirthField } from "@/components/registration/date-of-birth-field";
import { GenderField } from "@/components/registration/gender-field";
import { BloodDonationField } from "@/components/registration/blood-donation-field";
import { DEFAULT_RESET_PASSWORD } from "@/lib/password-defaults";
import { UppercaseNameInput } from "@/components/registration/uppercase-name-input";

export function ReferralEntryForm({
  amountInr,
  initialCode,
}: {
  amountInr: number;
  initialCode: string;
}) {
  const [state, formAction, pending] = useActionState(registerReferralEntry, initialActionState);
  const fieldErrors = state.status === "error" ? state.fieldErrors : undefined;
  const values = state.status === "error" ? state.values : undefined;
  // Remount on every new error so uncontrolled inputs re-apply defaultValue
  // below — otherwise a validation error (e.g. bad mobile number) would
  // wipe out every other field the member already filled in.
  const formKey = state.status === "error" ? state.submissionId ?? "error" : "initial";
  // Held here, outside the remounted <form>, so a validation error never
  // clears the chosen photo — a file input can't be refilled any other way.
  const [photoFile, setPhotoFile] = useState<File | null>(null);

  return (
    <form key={formKey} action={formAction} className="space-y-4">
      <div>
        <label htmlFor="referralCode" className="block text-sm font-medium text-navy-800">
          Friend&apos;s Member ID or referral code <span className="text-red-500">*</span>
        </label>
        <input
          id="referralCode"
          name="referralCode"
          required
          defaultValue={values?.referralCode ?? initialCode}
          placeholder="DPH123456"
          className="mt-1 w-full rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />
        <FieldError messages={fieldErrors?.referralCode} />
      </div>

      <div>
        <label htmlFor="name" className="block text-sm font-medium text-navy-800">Full name <span className="text-red-500">*</span></label>
        <UppercaseNameInput id="name" name="name" required defaultValue={values?.name ?? ""} className="mt-1 w-full rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20" />
        <FieldError messages={fieldErrors?.name} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <GenderField defaultValue={values?.gender ?? ""} />
        <DateOfBirthField defaultDob={values?.dateOfBirth ?? ""} />
      </div>

      <PhotoUploadField file={photoFile} onFileChange={setPhotoFile} />

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="email" className="block text-sm font-medium text-navy-800">Email <span className="text-red-500">*</span></label>
          <input id="email" name="email" type="email" required defaultValue={values?.email ?? ""} className="mt-1 w-full rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20" />
          <FieldError messages={fieldErrors?.email} />
        </div>

        <div>
          <label htmlFor="city" className="block text-sm font-medium text-navy-800">City</label>
          <input id="city" name="city" defaultValue={values?.city ?? ""} className="mt-1 w-full rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20" />
          <FieldError messages={fieldErrors?.city} />
        </div>
      </div>

      <div>
        <label htmlFor="mobile" className="block text-sm font-medium text-navy-800">Mobile number <span className="text-red-500">*</span></label>
        <input id="mobile" name="mobile" inputMode="numeric" placeholder="98XXXXXXXX" required defaultValue={values?.mobile ?? ""} className="mt-1 w-full rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20" />
        <FieldError messages={fieldErrors?.mobile} />
      </div>

      <BloodDonationField
        bloodGroupDefault={values?.bloodGroup ?? ""}
        availableDefault={values?.availableToDonateBlood === "on"}
        errors={fieldErrors?.bloodGroup}
      />

      <div>
        <label htmlFor="password" className="block text-sm font-medium text-navy-800">Password <span className="text-red-500">*</span></label>
        <input id="password" name="password" type="password" required defaultValue={DEFAULT_RESET_PASSWORD} className="mt-1 w-full rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20" />
        <p className="mt-1 text-xs text-navy-500">
          Pre-filled with the default ({DEFAULT_RESET_PASSWORD}) — change it now, or keep it and
          change it later after logging in from My Profile.
        </p>
        <FieldError messages={fieldErrors?.password} />
      </div>

      <div>
        <label htmlFor="confirmPassword" className="block text-sm font-medium text-navy-800">Confirm password <span className="text-red-500">*</span></label>
        <input id="confirmPassword" name="confirmPassword" type="password" required defaultValue={DEFAULT_RESET_PASSWORD} className="mt-1 w-full rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20" />
        <FieldError messages={fieldErrors?.confirmPassword} />
      </div>

      <label className="flex items-start gap-2 text-sm text-navy-700">
        <input type="checkbox" name="consent" required defaultChecked={values?.consent === "on"} className="mt-1" />
        <span>I agree to the Terms &amp; Conditions and Privacy Policy, and consent to this registration. <span className="text-red-500">*</span></span>
      </label>
      <FieldError messages={fieldErrors?.consent} />

      {state.status === "error" && !fieldErrors && (
        <p className="text-sm text-red-600">{state.error}</p>
      )}

      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "Submitting..." : `Continue to ₹${amountInr} order`}
      </Button>
    </form>
  );
}
