"use client";

import { useState, useTransition } from "react";
import { selectProductForOrder } from "@/app/actions/products";
import { Button } from "@/components/ui/button";

type PickerProduct = {
  id: string;
  name: string;
  price: string;
  fileFormat: string;
  coverImageUrl: string | null;
};

export function OrderProductPicker({ orderId, products }: { orderId: string; products: PickerProduct[] }) {
  const [skipped, setSkipped] = useState(false);
  const [selectingId, setSelectingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function handleSelect(productId: string) {
    setError(null);
    setSelectingId(productId);
    startTransition(async () => {
      const result = await selectProductForOrder(orderId, productId);
      if (result && !result.ok) setError(result.error);
    });
  }

  if (skipped) {
    return (
      <div className="rounded-lg border border-navy-100 bg-navy-50 p-4 text-sm text-navy-600">
        No problem — your free product choice is still waiting. You can pick one anytime from
        your dashboard or the next time you log in.
      </div>
    );
  }

  return (
    <div>
      <p className="text-sm font-medium text-navy-900">
        Pick one product to download — this is a one-time choice for this order.
      </p>

      {products.length === 0 ? (
        <p className="mt-2 text-sm text-navy-500">No products are published yet.</p>
      ) : (
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {products.map((product) => (
            <div
              key={product.id}
              className="flex items-center gap-3 rounded-xl border border-navy-100 bg-white p-3 shadow-sm"
            >
              <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-navy-50">
                {product.coverImageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={product.coverImageUrl} alt="" className="h-full w-full object-cover" />
                ) : null}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-navy-900">{product.name}</p>
                <p className="text-xs text-navy-500">₹{product.price} · {product.fileFormat}</p>
              </div>
              <Button
                size="sm"
                disabled={pending}
                onClick={() => handleSelect(product.id)}
              >
                {pending && selectingId === product.id ? "Selecting..." : "Select"}
              </Button>
            </div>
          ))}
        </div>
      )}

      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}

      <button
        onClick={() => setSkipped(true)}
        className="mt-3 text-sm font-medium text-navy-500 underline hover:text-navy-700"
      >
        Skip for now
      </button>
    </div>
  );
}
