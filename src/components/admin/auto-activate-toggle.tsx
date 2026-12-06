import { SettingToggle } from "@/components/admin/setting-toggle";
import { AUTO_ACTIVATE_NEW_MEMBERS_KEY } from "@/lib/settings-keys";

/** Admin checkbox: auto-activate new registrations (ticked) or leave them PENDING for manual activation. */
export function AutoActivateToggle({ enabled }: { enabled: boolean }) {
  return (
    <SettingToggle
      settingKey={AUTO_ACTIVATE_NEW_MEMBERS_KEY}
      enabled={enabled}
      label="Auto activate new registrations"
      onText="On — new members are set to ACTIVE as soon as they register."
      offText="Off (manual) — new members stay PENDING until payment is verified or you activate them here."
    />
  );
}
