export type CricketActionState =
  | { status: "idle" }
  | {
      status: "error";
      error: string;
      fieldErrors?: Record<string, string[]>;
      values?: Record<string, string>;
      submissionId?: string;
    }
  | { status: "success"; teamCode: string; teamName: string };

export const initialCricketActionState: CricketActionState = { status: "idle" };

export type AddMemberActionState =
  | { status: "idle" }
  | {
      status: "error";
      error: string;
      fieldErrors?: Record<string, string[]>;
      values?: Record<string, string>;
      submissionId?: string;
    }
  | { status: "success" };

export const initialAddMemberActionState: AddMemberActionState = { status: "idle" };
