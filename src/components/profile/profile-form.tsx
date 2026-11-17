"use client";

import { useActionState, useEffect, useState } from "react";
import { Pencil } from "lucide-react";
import { updatePersonalInfo, updateBankDetails, updateContactDetails } from "@/app/actions/profile";
import { initialProfileActionState, type ProfileActionState } from "@/lib/profile-action-state";
import { Button } from "@/components/ui/button";

type ProfileAction = (prevState: ProfileActionState, formData: FormData) => Promise<ProfileActionState>;

/** After a successful save, automatically drop back to the read-only view once the "Saved." message has been visible briefly. */
function useAutoCloseOnSuccess(status: ProfileActionState["status"], onSuccess: () => void) {
  useEffect(() => {
    if (status !== "success") return;
    const timer = setTimeout(onSuccess, 900);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);
}

function SaveStatus({ state }: { state: ProfileActionState }) {
  return (
    <>
      {state.status === "error" && <p className="text-sm text-red-600">{state.error}</p>}
      {state.status === "success" && <p className="text-sm text-green-700">Saved.</p>}
    </>
  );
}

function SectionHeader({ title, onEdit }: { title: string; onEdit: () => void }) {
  return (
    <div className="flex items-center justify-between">
      <h3 className="text-sm font-semibold text-navy-900">{title}</h3>
      <button
        type="button"
        onClick={onEdit}
        className="flex items-center gap-1.5 rounded-lg border border-navy-200 px-3 py-1.5 text-xs font-medium text-navy-700 hover:bg-navy-50"
      >
        <Pencil size={13} />
        Edit
      </button>
    </div>
  );
}

function CancelButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-lg border border-navy-200 px-4 py-2 text-sm font-medium text-navy-700 hover:bg-navy-50"
    >
      Cancel
    </button>
  );
}

function ViewField({ label, value, className = "" }: { label: string; value: React.ReactNode; className?: string }) {
  return (
    <div className={className}>
      <p className="text-xs font-medium uppercase tracking-wide text-navy-500">{label}</p>
      <p className="mt-0.5 text-sm text-navy-900">
        {value || value === 0 ? value : <span className="text-navy-400">Not provided</span>}
      </p>
    </div>
  );
}

function formatDate(iso: string | null): string | null {
  if (!iso) return null;
  const [y, m, d] = iso.split("-");
  return `${d}-${m}-${y}`;
}

export function PersonalInfoForm({
  name,
  dateOfBirth,
  gender,
  bloodGroup,
  maritalStatus,
  address,
  city,
  state,
  pincode,
}: {
  name: string;
  dateOfBirth: string | null;
  gender: string | null;
  bloodGroup: string | null;
  maritalStatus: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  pincode: string | null;
}) {
  const [actionState, formAction, pending] = useActionState(updatePersonalInfo, initialProfileActionState);
  const [editing, setEditing] = useState(false);
  useAutoCloseOnSuccess(actionState.status, () => setEditing(false));

  if (!editing) {
    return (
      <div>
        <SectionHeader title="Personal details" onEdit={() => setEditing(true)} />
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <ViewField label="Full name" value={name} />
          <ViewField label="Date of birth" value={formatDate(dateOfBirth)} />
          <ViewField label="Gender" value={gender} />
          <ViewField label="Blood group" value={bloodGroup} />
          <ViewField label="Marital status" value={maritalStatus} />
          <ViewField label="Address" value={address} className="sm:col-span-2" />
          <ViewField label="City" value={city} />
          <ViewField label="State" value={state} />
          <ViewField label="Pincode" value={pincode} />
        </div>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Full name" name="name" defaultValue={name} required />
        <Field label="Date of birth" name="dateOfBirth" type="date" defaultValue={dateOfBirth ?? ""} />
        <Field label="Gender" name="gender" defaultValue={gender ?? ""} />
        <Field label="Blood group" name="bloodGroup" defaultValue={bloodGroup ?? ""} />
        <Field label="Marital status" name="maritalStatus" defaultValue={maritalStatus ?? ""} />
        <Field label="Address" name="address" defaultValue={address ?? ""} className="sm:col-span-2" />
        <Field label="City" name="city" defaultValue={city ?? ""} />
        <Field label="State" name="state" defaultValue={state ?? ""} />
        <Field label="Pincode" name="pincode" defaultValue={pincode ?? ""} />
      </div>
      <SaveStatus state={actionState} />
      <div className="flex gap-2">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving..." : "Save"}
        </Button>
        <CancelButton onClick={() => setEditing(false)} />
      </div>
    </form>
  );
}

export function BankDetailsForm({
  bankAccountHolderName,
  bankName,
  bankAccountNumber,
  bankIfscCode,
  bankBranchName,
}: {
  bankAccountHolderName: string | null;
  bankName: string | null;
  bankAccountNumber: string | null;
  bankIfscCode: string | null;
  bankBranchName: string | null;
}) {
  const [actionState, formAction, pending] = useActionState(updateBankDetails, initialProfileActionState);
  const [editing, setEditing] = useState(false);
  useAutoCloseOnSuccess(actionState.status, () => setEditing(false));

  if (!editing) {
    return (
      <div>
        <SectionHeader title="Bank details" onEdit={() => setEditing(true)} />
        <p className="mt-2 rounded-lg border border-gold-200 bg-gold-50/40 p-3 text-xs text-navy-600">
          Collected for future Golden Point payment settlement only. Golden Points are not cash
          and no payout is currently active — any reward tied to them is disabled pending legal
          review. See{" "}
          <a href="/terms" className="underline">Terms &amp; Conditions</a>.
        </p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <ViewField label="Account holder name" value={bankAccountHolderName} />
          <ViewField label="Bank name" value={bankName} />
          <ViewField label="Account number" value={bankAccountNumber} />
          <ViewField label="IFSC code" value={bankIfscCode} />
          <ViewField label="Branch name" value={bankBranchName} className="sm:col-span-2" />
        </div>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-4">
      <p className="rounded-lg border border-gold-200 bg-gold-50/40 p-3 text-xs text-navy-600">
        Collected for future Golden Point payment settlement only. Golden Points are not cash
        and no payout is currently active — any reward tied to them is disabled pending legal
        review. See{" "}
        <a href="/terms" className="underline">Terms &amp; Conditions</a>.
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Account holder name" name="bankAccountHolderName" defaultValue={bankAccountHolderName ?? ""} />
        <Field label="Bank name" name="bankName" defaultValue={bankName ?? ""} />
        <Field label="Account number" name="bankAccountNumber" defaultValue={bankAccountNumber ?? ""} />
        <Field label="IFSC code" name="bankIfscCode" defaultValue={bankIfscCode ?? ""} placeholder="e.g. SBIN0001234" />
        <Field label="Branch name" name="bankBranchName" defaultValue={bankBranchName ?? ""} className="sm:col-span-2" />
      </div>
      <SaveStatus state={actionState} />
      <div className="flex gap-2">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving..." : "Save"}
        </Button>
        <CancelButton onClick={() => setEditing(false)} />
      </div>
    </form>
  );
}

export function ContactDetailsForm({ email, mobile }: { email: string; mobile: string }) {
  const [actionState, formAction, pending] = useActionState(updateContactDetails, initialProfileActionState);
  const [editing, setEditing] = useState(false);
  useAutoCloseOnSuccess(actionState.status, () => setEditing(false));

  if (!editing) {
    return (
      <div>
        <SectionHeader title="Contact details" onEdit={() => setEditing(true)} />
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <ViewField label="Email address" value={email} />
          <ViewField label="Mobile number" value={mobile} />
        </div>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Email address" name="email" type="email" defaultValue={email} required />
        <Field label="Mobile number" name="mobile" defaultValue={mobile} required />
      </div>
      <p className="text-xs text-navy-500">Changing these updates how you log in — make sure you still have access to them.</p>
      <SaveStatus state={actionState} />
      <div className="flex gap-2">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving..." : "Save"}
        </Button>
        <CancelButton onClick={() => setEditing(false)} />
      </div>
    </form>
  );
}

/** Shared shape for the single-textarea sections: Education, Job, Hobby, Family detail, Sports. */
export function SingleTextAreaForm({
  action,
  fieldName,
  label,
  placeholder,
  defaultValue,
}: {
  action: ProfileAction;
  fieldName: string;
  label: string;
  placeholder?: string;
  defaultValue: string | null;
}) {
  const [actionState, formAction, pending] = useActionState(action, initialProfileActionState);
  const [editing, setEditing] = useState(false);
  useAutoCloseOnSuccess(actionState.status, () => setEditing(false));

  if (!editing) {
    return (
      <div>
        <SectionHeader title={label} onEdit={() => setEditing(true)} />
        <p className="mt-3 whitespace-pre-wrap text-sm text-navy-900">
          {defaultValue || <span className="text-navy-400">Not provided</span>}
        </p>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-4">
      <TextArea label={label} name={fieldName} defaultValue={defaultValue ?? ""} placeholder={placeholder} />
      <SaveStatus state={actionState} />
      <div className="flex gap-2">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving..." : "Save"}
        </Button>
        <CancelButton onClick={() => setEditing(false)} />
      </div>
    </form>
  );
}

function Field({
  label,
  name,
  defaultValue,
  type = "text",
  required = false,
  className = "",
  placeholder,
}: {
  label: string;
  name: string;
  defaultValue: string;
  type?: string;
  required?: boolean;
  className?: string;
  placeholder?: string;
}) {
  return (
    <div className={className}>
      <label htmlFor={name} className="block text-sm font-medium text-navy-800">
        {label}
      </label>
      <input
        id={name}
        name={name}
        type={type}
        defaultValue={defaultValue}
        required={required}
        placeholder={placeholder}
        className="mt-1 w-full rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
      />
    </div>
  );
}

function TextArea({
  label,
  name,
  defaultValue,
  placeholder,
}: {
  label: string;
  name: string;
  defaultValue: string;
  placeholder?: string;
}) {
  return (
    <div>
      <label htmlFor={name} className="block text-sm font-medium text-navy-800">
        {label}
      </label>
      <textarea
        id={name}
        name={name}
        defaultValue={defaultValue}
        placeholder={placeholder}
        rows={5}
        className="mt-1 w-full rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
      />
    </div>
  );
}
