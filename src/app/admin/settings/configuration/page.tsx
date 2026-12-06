import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { ArrowLeft, CheckCircle2, XCircle } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { isRazorpayConfigured } from "@/lib/razorpay";
import { isUpiPlaceholder } from "@/lib/upi";

function StatusRow({ label, configured, detail }: { label: string; configured: boolean; detail?: string | null }) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-lg border border-navy-100 bg-white px-4 py-3">
      <div className="min-w-0">
        <p className="text-sm font-medium text-navy-900">{label}</p>
        {detail && <p className="mt-0.5 truncate font-mono text-xs text-navy-500">{detail}</p>}
      </div>
      {configured ? (
        <span className="flex shrink-0 items-center gap-1 rounded-full bg-green-100 px-2.5 py-1 text-xs font-medium text-green-700">
          <CheckCircle2 size={13} />
          Configured
        </span>
      ) : (
        <span className="flex shrink-0 items-center gap-1 rounded-full bg-rose-100 px-2.5 py-1 text-xs font-medium text-rose-700">
          <XCircle size={13} />
          Not configured
        </span>
      )}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mt-8 space-y-3">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-navy-500">{title}</h2>
      {children}
    </div>
  );
}

export default async function AdminConfigurationPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/settings/configuration");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const env = process.env;
  const smtpConfigured = Boolean(env.SMTP_HOST && env.SMTP_PORT && env.SMTP_USER && env.SMTP_PASSWORD);
  const storageDriver = env.PRIVATE_STORAGE_DRIVER ?? "local";
  const storageConfigured =
    storageDriver === "s3"
      ? Boolean(env.S3_BUCKET && env.S3_REGION && env.S3_ACCESS_KEY_ID && env.S3_SECRET_ACCESS_KEY)
      : true;

  return (
    <div className="w-full px-4 py-12 sm:px-6 lg:px-10">
      <div className="mx-auto max-w-2xl">
        <Link href="/admin/settings" className="flex items-center gap-1.5 text-sm font-medium text-navy-600 hover:text-navy-900">
          <ArrowLeft size={14} />
          Settings
        </Link>

        <h1 className="mt-3 text-2xl font-semibold text-navy-900">Configuration</h1>
        <p className="mt-1 text-sm text-navy-600">
          Read-only status. These values live in the server&apos;s environment variables, not the
          database, so secrets are never shown or edited in the browser.
        </p>

        <Section title="Application">
          <StatusRow label="Site URL (NEXTAUTH_URL)" configured={Boolean(env.NEXTAUTH_URL)} detail={env.NEXTAUTH_URL} />
          <StatusRow label="Login secret (NEXTAUTH_SECRET)" configured={Boolean(env.NEXTAUTH_SECRET)} />
          <StatusRow label="Download link secret (DOWNLOAD_URL_SIGNING_SECRET)" configured={Boolean(env.DOWNLOAD_URL_SIGNING_SECRET)} />
          <StatusRow label="Default language (DEFAULT_LOCALE)" configured={Boolean(env.DEFAULT_LOCALE)} detail={env.DEFAULT_LOCALE} />
        </Section>

        <Section title="Email (SMTP)">
          <StatusRow
            label="Outgoing email"
            configured={smtpConfigured}
            detail={smtpConfigured ? `${env.SMTP_HOST}:${env.SMTP_PORT}` : "Emails are only logged to the server console"}
          />
          <StatusRow label="From address (SMTP_FROM)" configured={Boolean(env.SMTP_FROM || env.SMTP_USER)} detail={env.SMTP_FROM || env.SMTP_USER} />
        </Section>

        <Section title="Payments">
          <StatusRow label="Razorpay" configured={isRazorpayConfigured()} />
          <StatusRow label="UPI payee" configured={!isUpiPlaceholder()} />
          <Link href="/admin/payment-management/gateway-settings" className="inline-block text-sm font-medium text-indigo-600 hover:underline">
            Payment gateway details →
          </Link>
        </Section>

        <Section title="File storage">
          <StatusRow label="Product file storage" configured={storageConfigured} detail={`Driver: ${storageDriver}`} />
        </Section>

        <p className="mt-8 text-xs text-navy-500">
          To change these, update the server&apos;s <code>.env</code> file and restart the application.
        </p>
      </div>
    </div>
  );
}
