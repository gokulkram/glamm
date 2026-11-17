import type { FieldErrors } from "@/lib/registration/schemas";

export type ActionState =
  | { status: "idle" }
  | {
      status: "error";
      error: string;
      fieldErrors?: FieldErrors;
      // Non-sensitive fields the member already typed, echoed back so a
      // validation error on one field (e.g. mobile number) doesn't wipe out
      // everything else they filled in. Never includes password fields.
      values?: Record<string, string>;
      // Changes on every error so the form can remount and re-apply
      // `values` as fresh defaultValue — React/Next.js clears uncontrolled
      // form fields after a form action submits, success or not.
      submissionId?: string;
    }
  | { status: "success"; orderId: string };

export const initialActionState: ActionState = { status: "idle" };
