export type MemberPaymentActionState =
  | { status: "idle" }
  | { status: "error"; error: string; fieldErrors?: Record<string, string[]>; values?: Record<string, string> }
  | { status: "success" };

export const initialMemberPaymentActionState: MemberPaymentActionState = { status: "idle" };
