export type NewsEventActionState =
  | { status: "idle" }
  | { status: "error"; error: string; fieldErrors?: Record<string, string[]> }
  | { status: "success" };

export const initialNewsEventActionState: NewsEventActionState = { status: "idle" };
