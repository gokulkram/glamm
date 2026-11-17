export type BloodBankActionState =
  | { status: "idle" }
  | { status: "error"; error: string; fieldErrors?: Record<string, string[]>; values?: Record<string, string> }
  | { status: "success" };

export const initialBloodBankActionState: BloodBankActionState = { status: "idle" };
