export type AnnouncementActionState =
  | { status: "idle" }
  | { status: "error"; error: string; fieldErrors?: Record<string, string[]> }
  | { status: "success" };

export const initialAnnouncementActionState: AnnouncementActionState = { status: "idle" };
