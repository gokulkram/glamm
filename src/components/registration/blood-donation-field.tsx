"use client";

import { useState } from "react";
import { PROFILE_BLOOD_GROUPS } from "@/lib/blood-groups";
import { FieldError } from "@/components/registration/field-error";

export function BloodDonationField({
  bloodGroupDefault = "",
  availableDefault = false,
  errors,
}: {
  bloodGroupDefault?: string;
  availableDefault?: boolean;
  errors?: string[];
}) {
  // A donor must say which blood group they are, so the group becomes required once "Yes" is picked.
  const [willDonate, setWillDonate] = useState(availableDefault);

  return (
    <div className="rounded-lg border border-navy-100 bg-navy-50/40 p-4">
      <p className="text-sm font-medium text-navy-800">Are you interested in donating blood?</p>
      <p className="text-xs text-navy-500">
        Opt in to appear in donor search results for members in need — you can change this anytime from your profile.
      </p>
      <div className="mt-1.5 flex gap-4">
        <label className="flex items-center gap-2 text-sm text-navy-700">
          <input
            type="radio"
            name="availableToDonateBlood"
            value="on"
            defaultChecked={availableDefault}
            onChange={() => setWillDonate(true)}
          />
          Yes
        </label>
        <label className="flex items-center gap-2 text-sm text-navy-700">
          <input
            type="radio"
            name="availableToDonateBlood"
            value="off"
            defaultChecked={!availableDefault}
            onChange={() => setWillDonate(false)}
          />
          No
        </label>
      </div>

      <label htmlFor="bloodGroup" className="mt-4 block text-sm font-medium text-navy-800">
        Blood group{" "}
        {willDonate ? <span className="text-red-500">*</span> : <span className="font-normal text-navy-400">(optional)</span>}
      </label>
      <select
        id="bloodGroup"
        name="bloodGroup"
        defaultValue={bloodGroupDefault}
        required={willDonate}
        className="mt-1 w-full max-w-[160px] rounded-lg border border-navy-200 bg-white px-3 py-2 text-sm shadow-sm transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
      >
        <option value="">Select...</option>
        {PROFILE_BLOOD_GROUPS.map((g) => (
          <option key={g} value={g}>
            {g}
          </option>
        ))}
      </select>
      {willDonate && <p className="mt-1 text-xs text-navy-500">Required for blood donors.</p>}
      <FieldError messages={errors} />
    </div>
  );
}
