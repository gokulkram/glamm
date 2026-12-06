import type { FieldErrors } from "@/lib/products/schemas";

export type ProductActionState =
  | { status: "idle" }
  | { status: "error"; error: string; fieldErrors?: FieldErrors };

export const initialProductActionState: ProductActionState = { status: "idle" };
