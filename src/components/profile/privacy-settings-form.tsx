"use client";

import { useActionState } from "react";
import { updatePrivacySettings } from "@/app/actions/profile";
import { initialProfileActionState } from "@/lib/profile-action-state";
import { ChatSettingsField } from "@/components/registration/chat-settings-field";
import { Button } from "@/components/ui/button";

export function PrivacySettingsForm({
  showPhotoToOthers,
  showOnlineStatus,
  chatReachability,
}: {
  showPhotoToOthers: boolean;
  showOnlineStatus: boolean;
  chatReachability: "LEGS_ONLY" | "ALL_COMPANY";
}) {
  const [state, formAction, pending] = useActionState(updatePrivacySettings, initialProfileActionState);

  return (
    <form action={formAction} className="space-y-4">
      <label className="flex items-start gap-2 text-sm text-navy-700">
        <input
          type="checkbox"
          name="showPhotoToOthers"
          defaultChecked={showPhotoToOthers}
          className="mt-1"
        />
        <span>
          Show my photo to other members (in the tree view). If left unchecked, others see a
          generic avatar — your own photo is always visible to you.
        </span>
      </label>

      <ChatSettingsField showOnlineDefault={showOnlineStatus} reachabilityDefault={chatReachability} />

      {state.status === "error" && <p className="text-sm text-red-600">{state.error}</p>}
      {state.status === "success" && <p className="text-sm text-green-700">Settings saved.</p>}

      <Button type="submit" disabled={pending}>
        {pending ? "Saving..." : "Save settings"}
      </Button>
    </form>
  );
}
