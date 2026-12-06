"use client";

import { useRef, useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { requestWithdrawal, sendWithdrawalOtp } from "@/app/actions/withdrawals";
import { calculateWithdrawal, type WithdrawalChargeSettings } from "@/lib/withdrawal-calc";
import { Button } from "@/components/ui/button";

type Bank = { accountNumber: string; accountHolder: string; ifscCode: string; bankName: string; isVerified: boolean };

const inr = (n: number) => `₹${n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const inputCls =
  "mt-1 w-full rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20";

function ReadOnly({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs font-medium text-navy-500">{label}</p>
      <p className="mt-1 rounded-lg bg-navy-50 px-3 py-2 text-sm font-medium text-navy-900">{value}</p>
    </div>
  );
}

export function RequestWithdrawalForm({
  memberId,
  memberName,
  available,
  bank,
  settings,
}: {
  memberId: string;
  memberName: string;
  available: number;
  bank: Bank;
  settings: WithdrawalChargeSettings;
}) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [amount, setAmount] = useState("");
  const [otpInfo, setOtpInfo] = useState<string | null>(null);
  const [devCode, setDevCode] = useState<string | null>(null);
  const [otpSent, setOtpSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [sendingOtp, startOtp] = useTransition();
  const [submitting, startSubmit] = useTransition();

  const calc = calculateWithdrawal(Number(amount), settings);
  const overLimit = calc.amount > available;
  const masked = bank.accountNumber.length > 4 ? `${"•".repeat(Math.max(0, bank.accountNumber.length - 4))}${bank.accountNumber.slice(-4)}` : bank.accountNumber;

  function requestOtp() {
    setError(null);
    startOtp(async () => {
      const res = await sendWithdrawalOtp();
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setOtpSent(true);
      setDevCode(res.devCode ?? null);
      setOtpInfo(`OTP sent to ${res.sentTo}. It is valid for 10 minutes.`);
    });
  }

  // A plain submit handler (not <form action>): React 19 clears uncontrolled fields after
  // every form action, which would wipe the UPI ID / OTP when a submit fails (e.g. wrong OTP).
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    setError(null);
    setSuccess(false);
    startSubmit(async () => {
      const res = await requestWithdrawal(formData);
      if (!res.ok) {
        setError(res.error ?? "Could not submit your request.");
        return;
      }
      formRef.current?.reset();
      setAmount("");
      setOtpSent(false);
      setOtpInfo(null);
      setDevCode(null);
      setSuccess(true);
      router.refresh();
    });
  }

  if (available <= 0) {
    return (
      <div className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <ReadOnly label="Member ID" value={memberId} />
          <ReadOnly label="Member Name" value={memberName} />
        </div>
        <ReadOnly label="Available Balance" value={inr(0)} />
        <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
          You have no available balance to withdraw right now.
        </p>
      </div>
    );
  }

  return (
    <form ref={formRef} onSubmit={submit} className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <ReadOnly label="Member ID" value={memberId} />
        <ReadOnly label="Member Name" value={memberName} />
      </div>
      <ReadOnly label="Available Balance" value={inr(available)} />

      <div>
        <label className="block text-sm font-medium text-navy-800">Withdrawal Amount (₹)</label>
        <input
          name="amountInr"
          type="number"
          min="1"
          max={available}
          step="0.01"
          required
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          className={inputCls}
          placeholder={`Up to ${inr(available)}`}
        />
        {overLimit && <p className="mt-1 text-xs text-red-600">More than your available balance.</p>}
      </div>

      <div className="rounded-lg border border-navy-100 p-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-navy-500">
          Paid to bank account {bank.isVerified ? <span className="text-green-700">· verified</span> : <span className="text-amber-700">· not yet verified</span>}
        </p>
        <div className="mt-2 grid gap-3 sm:grid-cols-3">
          <ReadOnly label="Bank Account" value={`${masked} · ${bank.bankName}`} />
          <ReadOnly label="Account Holder Name" value={bank.accountHolder} />
          <ReadOnly label="IFSC Code" value={bank.ifscCode} />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-navy-800">
          UPI ID <span className="font-normal text-navy-500">(optional)</span>
        </label>
        <input name="upiId" type="text" placeholder="name@bank" className={inputCls} />
      </div>

      <dl className="space-y-1.5 rounded-lg bg-navy-50 p-3 text-sm">
        <div className="flex justify-between text-navy-700">
          <dt>Withdrawal amount</dt>
          <dd>{inr(calc.amount)}</dd>
        </div>
        <div className="flex justify-between text-navy-700">
          <dt>
            Withdrawal charges
            <span className="ml-1 text-xs text-navy-500">
              ({settings.chargePercent}%{settings.chargeFlatInr > 0 ? ` + ${inr(settings.chargeFlatInr)}` : ""})
            </span>
          </dt>
          <dd className="text-rose-600">− {inr(calc.charges)}</dd>
        </div>
        <div className="flex justify-between text-navy-700">
          <dt>
            TDS <span className="text-xs text-navy-500">({settings.tdsPercent > 0 ? `${settings.tdsPercent}%` : "not applicable"})</span>
          </dt>
          <dd className="text-rose-600">− {inr(calc.tds)}</dd>
        </div>
        <div className="flex justify-between border-t border-navy-200 pt-1.5 font-semibold text-navy-900">
          <dt>Net Payable Amount</dt>
          <dd>{inr(Math.max(0, calc.net))}</dd>
        </div>
      </dl>

      <div>
        <label className="block text-sm font-medium text-navy-800">OTP Verification</label>
        <div className="mt-1 flex gap-2">
          <input
            name="otp"
            inputMode="numeric"
            pattern="\d{6}"
            maxLength={6}
            required
            placeholder="6-digit OTP"
            className={`${inputCls} mt-0 tracking-widest`}
          />
          <button
            type="button"
            onClick={requestOtp}
            disabled={sendingOtp || calc.amount <= 0 || overLimit}
            className="shrink-0 rounded-lg border border-navy-200 px-3 py-2 text-sm font-medium text-navy-700 hover:bg-navy-50 disabled:opacity-50"
          >
            {sendingOtp ? "Sending…" : otpSent ? "Resend OTP" : "Send OTP"}
          </button>
        </div>
        {otpInfo && <p className="mt-1 text-xs text-navy-600">{otpInfo}</p>}
        {devCode && (
          <p className="mt-1 rounded bg-amber-50 px-2 py-1 text-xs text-amber-800">
            Test mode (email not set up): your OTP is <strong className="tracking-widest">{devCode}</strong>
          </p>
        )}
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}
      {success && <p className="text-sm text-green-700">Withdrawal request submitted. You can follow its status below.</p>}
      <Button type="submit" disabled={submitting || !otpSent || overLimit || calc.net <= 0}>
        {submitting ? "Submitting…" : "Submit Withdrawal Request"}
      </Button>
    </form>
  );
}
