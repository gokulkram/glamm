export type ResetPasswordState =
  | { status: "idle" }
  | { status: "error"; error: string }
  | { status: "success" };

export const initialResetPasswordState: ResetPasswordState = { status: "idle" };
