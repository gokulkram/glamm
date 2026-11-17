import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { ArrowLeft, CheckCircle2, XCircle } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { isRazorpayConfigured } from "@/lib/razorpay";
import { isUpiPlaceholder, getUpiPayeeId } from "@/lib/upi";

function mask(value: string | undefined) {
  if (!value) return null;
  if (value.length <= 4) return "••••";
  return `${value.slice(0, 4)}${"•".repeat(Math.max(value.length - 8, 4))}${value.slice(-4)}`;
}

function StatusRow({ label, configured, maskedValue }: { label: string; configured: boolean; maskedValue?: string | null }) {
  return (
    <div className="flex items-center justify-between rounded-lg border border-navy-100 bg-white px-4 py-3">
      <div>
        <p className="text-sm font-medium text-navy-900">{label}</p>
        {maskedValue && <p className="mt-0.5 font-mono text-xs text-navy-500">{maskedValue}</p>}
      </div>
      {configured ? (
        <span className="flex items-center gap-1 rounded-full bg-green-100 px-2.5 py-1 text-xs font-medium text-green-700">
          <CheckCircle2 size={13} />
          Configured
        </span>
      ) : (
        <span className="flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-1 text-xs font-medium text-rose-700">
          <XCircle size={13} />
          Not configured
        </span>
      )}
    </div>
  );
}

export default async function PaymentGatewaySettingsPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/payment-management/gateway-settings");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const razorpayConfigured = isRazorpayConfigured();
  const webhookConfigured = Boolean(process.env.RAZORPAY_WEBHOOK_SECRET);
  const upiConfigured = !isUpiPlaceholder();

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <Link href="/admin/payment-management" className="flex items-center gap-1.5 text-sm font-medium text-navy-600 hover:text-navy-900">
        <ArrowLeft size={14} />
        Payment Management
      </Link>

      <h1 className="mt-3 text-2xl font-semibold text-navy-900">Payment Gateway Settings</h1>
      <p className="mt-1 text-sm text-navy-600">
        Read-only status. These keys live in the server&apos;s environment variables, not the
        database, and can&apos;t be edited from this page — they&apos;re kept out of the browser to avoid
        exposing live payment credentials through a web form.
      </p>

      <div className="mt-6 space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-navy-500">Razorpay</h2>
        <StatusRow label="Key ID (RAZORPAY_KEY_ID)" configured={razorpayConfigured} maskedValue={mask(process.env.RAZORPAY_KEY_ID)} />
        <StatusRow label="Key Secret (RAZORPAY_KEY_SECRET)" configured={razorpayConfigured} />
        <StatusRow label="Webhook Secret (RAZORPAY_WEBHOOK_SECRET)" configured={webhookConfigured} />
      </div>

      <div className="mt-8 space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-navy-500">UPI (self-reported QR payments)</h2>
        <StatusRow label="Payee UPI ID (UPI_PAYEE_ID)" configured={upiConfigured} maskedValue={upiConfigured ? mask(getUpiPayeeId()) : null} />
      </div>

      <p className="mt-8 text-xs text-navy-500">
        To change these, update the values in the server&apos;s <code>.env</code> file and restart the
        application.
      </p>
    </div>
  );
}
