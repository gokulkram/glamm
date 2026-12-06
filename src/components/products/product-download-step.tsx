"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Clock, Download, Loader2 } from "lucide-react";
import { prepareProductDownload } from "@/app/actions/product-download";

export type StepProduct = { id: string; name: string; price: string; fileFormat: string; coverImageUrl: string | null };

/** Saves the browser's file using the name the server sends, without leaving the page. */
async function downloadFile(url: string) {
  const res = await fetch(url);
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new Error(body?.error ?? "The download failed. Try again.");
  }
  const blob = await res.blob();
  const name = /filename="([^"]+)"/.exec(res.headers.get("Content-Disposition") ?? "")?.[1] ?? "product";
  const href = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = href;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(href), 10_000);
}

/**
 * Step after a paid registration: download one free product now, or "Download
 * later". Either way the member continues to `nextHref` (the referral share page).
 */
export function ProductDownloadStep({
  orderId,
  products,
  chosen,
  nextHref,
  nextLabel,
}: {
  orderId: string;
  products: StepProduct[];
  /** A product already picked for this order (one-time choice). */
  chosen: StepProduct | null;
  nextHref: string;
  nextLabel: string;
}) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleDownload(product: StepProduct) {
    setError(null);
    setBusyId(product.id);
    try {
      const res = await prepareProductDownload(orderId, product.id);
      if (!res.ok) throw new Error(res.error);
      await downloadFile(`/api/downloads/${res.token}`);
      setDone(product.name);
      setTimeout(() => router.push(nextHref), 2500);
    } catch (e) {
      setError(e instanceof Error ? e.message : "The download failed. Try again.");
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  if (done) {
    return (
      <div className="rounded-2xl border border-green-200 bg-green-50 p-6 text-center">
        <CheckCircle2 size={36} className="mx-auto text-green-600" />
        <p className="mt-3 text-base font-semibold text-green-900">{done} is downloading</p>
        <p className="mt-1 text-sm text-green-800">Taking you to the next step…</p>
        <button type="button" onClick={() => router.push(nextHref)} className="mt-4 text-sm font-medium text-green-800 underline">
          {nextLabel} now
        </button>
      </div>
    );
  }

  const list = chosen ? [chosen] : products;

  return (
    <div>
      <p className="text-sm text-navy-600">
        {chosen
          ? "You've chosen this product. Download it now — you can download it once."
          : "Pick one product to download — it's a one-time choice for this registration, and you can download it once."}
      </p>

      {list.length === 0 ? (
        <p className="mt-4 rounded-lg bg-navy-50 p-4 text-sm text-navy-600">No products are available yet. Use Download later and come back soon.</p>
      ) : (
        <div className="mt-4 grid gap-4 sm:grid-cols-2 2xl:grid-cols-3">
          {list.map((p) => (
            <div key={p.id} className="flex flex-col overflow-hidden rounded-2xl border border-navy-100 bg-white shadow-sm">
              <div className="aspect-[4/3] w-full bg-navy-50">
                {p.coverImageUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.coverImageUrl} alt="" className="h-full w-full object-cover" />
                )}
              </div>
              <div className="flex flex-1 flex-col p-4">
                <p className="text-sm font-semibold text-navy-900">{p.name}</p>
                <p className="mt-0.5 text-xs text-navy-500">
                  ₹{p.price} value · {p.fileFormat}
                </p>
                <button
                  type="button"
                  onClick={() => handleDownload(p)}
                  disabled={!!busyId}
                  className="mt-4 inline-flex items-center justify-center gap-2 rounded-lg bg-navy-900 px-4 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-navy-800 disabled:opacity-60"
                >
                  {busyId === p.id ? <Loader2 size={15} className="animate-spin" /> : <Download size={15} />}
                  {busyId === p.id ? "Preparing…" : "Download"}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-navy-100 bg-navy-50/60 px-4 py-3">
        <p className="text-xs text-navy-600">Not now? Your product stays waiting — you&apos;ll see a reminder on your home page.</p>
        <button
          type="button"
          onClick={() => router.push(nextHref)}
          disabled={!!busyId}
          className="inline-flex items-center gap-1.5 rounded-lg border border-navy-300 bg-white px-4 py-2 text-sm font-medium text-navy-800 shadow-sm hover:bg-navy-50 disabled:opacity-60"
        >
          <Clock size={15} /> Download later
        </button>
      </div>
    </div>
  );
}
