"use client";

import { useState, useTransition } from "react";
import { selectProductForOrder } from "@/app/actions/products";
import { Button } from "@/components/ui/button";

export function SelectProductButton({
  orderId,
  productId,
}: {
  orderId: string;
  productId: string;
}) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <div>
      <Button
        className="w-full"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            setError(null);
            const result = await selectProductForOrder(orderId, productId);
            if (!result.ok) setError(result.error);
          })
        }
      >
        {pending ? "Choosing..." : "Choose this product for my order"}
      </Button>
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
    </div>
  );
}
