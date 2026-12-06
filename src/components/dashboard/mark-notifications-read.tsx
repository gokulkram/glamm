"use client";

import { useEffect } from "react";
import { markNotificationsReadAction } from "@/app/actions/notifications";

/** Marks the member's notifications as read once the Notifications page has been shown. */
export function MarkNotificationsRead({ hasUnread }: { hasUnread: boolean }) {
  useEffect(() => {
    if (hasUnread) void markNotificationsReadAction();
  }, [hasUnread]);
  return null;
}
