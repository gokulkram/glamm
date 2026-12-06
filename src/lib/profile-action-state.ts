export type ProfileActionState = { status: "idle" } | { status: "error"; error: string } | { status: "success" };

export const initialProfileActionState: ProfileActionState = { status: "idle" };
