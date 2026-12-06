"use client";

import { useState } from "react";

type Mode = "dob" | "age";

function calcAge(dobStr: string): number | null {
  const dob = new Date(dobStr);
  if (Number.isNaN(dob.getTime())) return null;
  const today = new Date();
  let age = today.getFullYear() - dob.getFullYear();
  const m = today.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) age--;
  return age >= 0 ? age : null;
}

function approxDobFromAge(ageStr: string): string {
  const age = Number(ageStr);
  if (!age || age <= 0 || age > 120) return "";
  const year = new Date().getFullYear() - age;
  return `${year}-01-01`;
}

export function DateOfBirthField({
  dobFieldName = "dateOfBirth",
  defaultDob = "",
}: {
  dobFieldName?: string;
  defaultDob?: string;
}) {
  const [mode, setMode] = useState<Mode>("dob");
  const [dobValue, setDobValue] = useState(defaultDob);
  const [ageValue, setAgeValue] = useState(defaultDob ? String(calcAge(defaultDob) ?? "") : "");

  // The single value actually submitted for the DOB field, regardless of
  // which entry mode is active — age-only entry is converted to an
  // approximate date (Jan 1 of the matching birth year).
  const effectiveDob = mode === "dob" ? dobValue : approxDobFromAge(ageValue);
  const computedAge = mode === "dob" && dobValue ? calcAge(dobValue) : null;

  return (
    <div>
      <input type="hidden" name={dobFieldName} value={effectiveDob} />

      {/* h-5 keeps this row the same height as a plain label, so the input lines up with a field beside it */}
      <div className="flex h-5 items-center justify-between gap-2">
        <label className="block whitespace-nowrap text-sm font-medium text-navy-800">
          {mode === "dob" ? "Date of birth" : "Age"}
        </label>
        <div className="flex shrink-0 overflow-hidden rounded-full border border-navy-200 text-[11px] font-medium leading-none">
          <button
            type="button"
            onClick={() => setMode("dob")}
            title="Enter date of birth"
            className={`px-2 py-0.5 ${mode === "dob" ? "bg-navy-900 text-white" : "text-navy-600 hover:bg-navy-50"}`}
          >
            DOB
          </button>
          <button
            type="button"
            onClick={() => setMode("age")}
            title="Enter age instead"
            className={`px-2 py-0.5 ${mode === "age" ? "bg-navy-900 text-white" : "text-navy-600 hover:bg-navy-50"}`}
          >
            Age
          </button>
        </div>
      </div>

      {mode === "dob" ? (
        <>
          <input
            type="date"
            value={dobValue}
            onChange={(e) => setDobValue(e.target.value)}
            className="mt-1 w-full rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
          {computedAge !== null && (
            <p className="mt-1 text-xs text-navy-500">Age: {computedAge}</p>
          )}
        </>
      ) : (
        <input
          type="number"
          min={0}
          max={120}
          value={ageValue}
          onChange={(e) => setAgeValue(e.target.value)}
          placeholder="e.g. 28"
          className="mt-1 w-full rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />
      )}
    </div>
  );
}
