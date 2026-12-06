"use client";

import { useActionState } from "react";
import { updatePrivacySettings } from "@/app/actions/profile";
import { initialProfileActionState } from "@/lib/profile-action-state";
import { ChatSettingsField } from "@/components/registration/chat-settings-field";
import { Button } from "@/components/ui/button";

export function PrivacySettingsForm({
  showPhotoToOthers,
  showOnlineStatus,
  readReceiptsEnabled,
  chatReachability,
  showPhotoInLevelChart,
  showMobileInLevelChart,
}: {
  showPhotoToOthers: boolean;
  showOnlineStatus: boolean;
  readReceiptsEnabled: boolean;
  chatReachability: "LEGS_ONLY" | "ALL_COMPANY";
  showPhotoInLevelChart: boolean;
  showMobileInLevelChart: boolean;
}) {
  const [state, formAction, pending] = useActionState(updatePrivacySettings, initialProfileActionState);

  return (
    <form action={formAction} className="space-y-4">
      <fieldset className="rounded-xl border border-indigo-100 bg-indigo-50/40 p-4">
        <legend className="px-1 text-sm font-semibold text-navy-900">Level Chart — what other members see</legend>
        <p className="text-xs text-navy-500">
          Applies to every other member&apos;s Level Chart where you appear. You always see your own details.
        </p>
        <div className="mt-3 space-y-3">
          <label className="flex items-start gap-2 text-sm text-navy-700">
            <input type="hidden" name="showPhotoInLevelChart" value="off" />
            <input type="checkbox" name="showPhotoInLevelChart" value="on" defaultChecked={showPhotoInLevelChart} className="mt-1" />
            <span>
              <span className="font-medium text-navy-900">Show my photo.</span> If turned off, others see a generic avatar.
            </span>
          </label>
          <label className="flex items-start gap-2 text-sm text-navy-700">
            <input type="hidden" name="showMobileInLevelChart" value="off" />
            <input type="checkbox" name="showMobileInLevelChart" value="on" defaultChecked={showMobileInLevelChart} className="mt-1" />
            <span>
              <span className="font-medium text-navy-900">Show my mobile number.</span> If turned off, others see &quot;Hidden&quot;.
            </span>
          </label>
        </div>
      </fieldset>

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

      <label className="flex items-start gap-2 text-sm text-navy-700">
        <input type="hidden" name="readReceiptsEnabled" value="off" />
        <input
          type="checkbox"
          name="readReceiptsEnabled"
          value="on"
          defaultChecked={readReceiptsEnabled}
          className="mt-1"
        />
        <span>
          Show read receipts in chat. If turned off, people you message only ever see a
          &quot;delivered&quot; tick on their messages to you, never &quot;read&quot;.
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
