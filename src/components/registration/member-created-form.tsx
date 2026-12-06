"use client";

import { useActionState, useState } from "react";
import { registerMemberCreated } from "@/app/actions/registration";
import { initialActionState } from "@/lib/registration/types";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/registration/field-error";
import { PhotoUploadField } from "@/components/registration/photo-upload-field";
import { DateOfBirthField } from "@/components/registration/date-of-birth-field";
import { GenderField } from "@/components/registration/gender-field";
import { DEFAULT_RESET_PASSWORD } from "@/lib/password-defaults";
import { UppercaseNameInput } from "@/components/registration/uppercase-name-input";

export function MemberCreatedForm({ amountInr }: { amountInr: number }) {
  const [state, formAction, pending] = useActionState(registerMemberCreated, initialActionState);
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
        <label htmlFor="customerName" className="block text-sm font-medium text-navy-800">Customer&apos;s full name <span className="text-red-500">*</span></label>
        <UppercaseNameInput id="customerName" name="customerName" required defaultValue={values?.customerName ?? ""} className="mt-1 w-full rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20" />
        <FieldError messages={fieldErrors?.customerName} />
      </div>

      <GenderField fieldName="customerGender" defaultValue={values?.customerGender ?? ""} />

      <DateOfBirthField dobFieldName="customerDateOfBirth" defaultDob={values?.customerDateOfBirth ?? ""} />

      <PhotoUploadField label="Customer's photo" file={photoFile} onFileChange={setPhotoFile} />

      <div>
        <label htmlFor="customerEmail" className="block text-sm font-medium text-navy-800">Customer&apos;s email <span className="text-red-500">*</span></label>
        <input id="customerEmail" name="customerEmail" type="email" required defaultValue={values?.customerEmail ?? ""} className="mt-1 w-full rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20" />
        <FieldError messages={fieldErrors?.customerEmail} />
      </div>

      <div>
        <label htmlFor="customerCity" className="block text-sm font-medium text-navy-800">Customer&apos;s city</label>
        <input id="customerCity" name="customerCity" defaultValue={values?.customerCity ?? ""} className="mt-1 w-full rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20" />
        <FieldError messages={fieldErrors?.customerCity} />
      </div>

      <div>
        <label htmlFor="customerMobile" className="block text-sm font-medium text-navy-800">Customer&apos;s mobile number <span className="text-red-500">*</span></label>
        <input id="customerMobile" name="customerMobile" inputMode="numeric" placeholder="98XXXXXXXX" required defaultValue={values?.customerMobile ?? ""} className="mt-1 w-full rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20" />
        <FieldError messages={fieldErrors?.customerMobile} />
      </div>

      <div>
        <label htmlFor="initialPassword" className="block text-sm font-medium text-navy-800">
          Set an initial password for the customer <span className="text-red-500">*</span>
        </label>
        <input id="initialPassword" name="initialPassword" type="password" required defaultValue={DEFAULT_RESET_PASSWORD} className="mt-1 w-full rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20" />
        <p className="mt-1 text-xs text-navy-500">
          Pre-filled with the default ({DEFAULT_RESET_PASSWORD}) — change it now, or share this
          with the customer so they can log in and change it later.
        </p>
        <FieldError messages={fieldErrors?.initialPassword} />
      </div>

      <label className="flex items-start gap-2 text-sm text-navy-700">
        <input type="checkbox" name="consent" required defaultChecked={values?.consent === "on"} className="mt-1" />
        <span>I confirm the customer has given explicit consent to create this account and order on their behalf. <span className="text-red-500">*</span></span>
      </label>
      <FieldError messages={fieldErrors?.consent} />

      {state.status === "error" && !fieldErrors && (
        <p className="text-sm text-red-600">{state.error}</p>
      )}

      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "Submitting..." : `Create order for ₹${amountInr}`}
      </Button>
    </form>
  );
}
