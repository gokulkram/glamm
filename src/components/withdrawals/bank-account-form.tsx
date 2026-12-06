"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Pencil } from "lucide-react";
import { saveBankAccountDetail } from "@/app/actions/withdrawals";
import { Button } from "@/components/ui/button";

type Bank = { accountHolder: string; accountNumber: string; ifscCode: string; bankName: string };

const inputCls =
  "mt-1 w-full rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20";

function View({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs font-medium text-navy-500">{label}</p>
      <p className="mt-0.5 text-sm font-medium text-navy-900">{value}</p>
    </div>
  );
}

/**
 * Bank details for withdrawals. Shown read-only once saved (or filled in from the
 * Profile page), with an Edit button. Saving here also updates the Profile.
 */
export function BankAccountForm({ initial, fromProfile = false }: { initial: Bank | null; fromProfile?: boolean }) {
  const router = useRouter();
  const [editing, setEditing] = useState(!initial);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [pending, setPending] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    setPending(true);
    setError(null);
    setSuccess(false);
    const result = await saveBankAccountDetail(formData);
    setPending(false);
    if (!result.ok) {
      setError(result.error ?? "Could not save bank details.");
      return;
    }
    setSuccess(true);
    setEditing(false);
    router.refresh();
  }

  if (initial && !editing) {
    return (
      <div className="space-y-3">
        {fromProfile && (
          <p className="rounded-lg bg-sky-50 px-3 py-2 text-xs text-sky-800">Filled in from your Profile page bank details.</p>
        )}
        <View label="Account holder name" value={initial.accountHolder} />
        <View label="Account number" value={initial.accountNumber} />
        <View label="IFSC code" value={initial.ifscCode} />
        <View label="Bank name" value={initial.bankName} />
        {success && <p className="text-sm text-green-700">Saved. Your Profile bank details were updated too.</p>}
        <button
          type="button"
          onClick={() => {
            setEditing(true);
            setSuccess(false);
          }}
          className="inline-flex items-center gap-1.5 rounded-lg border border-navy-200 px-3 py-1.5 text-sm font-medium text-navy-700 hover:bg-navy-50"
        >
          <Pencil size={14} /> Edit
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div>
        <label className="block text-sm font-medium text-navy-800">Account holder name</label>
        <input name="accountHolder" defaultValue={initial?.accountHolder} required className={inputCls} />
      </div>
      <div>
        <label className="block text-sm font-medium text-navy-800">Account number</label>
        <input name="accountNumber" inputMode="numeric" defaultValue={initial?.accountNumber} required className={inputCls} />
      </div>
      <div>
        <label className="block text-sm font-medium text-navy-800">IFSC code</label>
        <input name="ifscCode" defaultValue={initial?.ifscCode} required placeholder="e.g. SBIN0001234" className={`${inputCls} uppercase`} />
      </div>
      <div>
        <label className="block text-sm font-medium text-navy-800">Bank name</label>
        <input name="bankName" defaultValue={initial?.bankName} required className={inputCls} />
      </div>
      <p className="text-xs text-navy-500">These are also saved to your Profile page. Changing the account needs admin re-verification.</p>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="flex items-center gap-2">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving..." : "Save bank details"}
        </Button>
        {initial && (
          <button type="button" onClick={() => setEditing(false)} className="text-sm text-navy-500 hover:text-navy-800">
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
