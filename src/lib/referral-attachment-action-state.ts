export type ReferralAttachmentActionState =
  | { status: "idle" }
  | { status: "error"; error: string; fieldErrors?: Record<string, string[]> }
  | { status: "success" };

export const initialReferralAttachmentActionState: ReferralAttachmentActionState = { status: "idle" };
