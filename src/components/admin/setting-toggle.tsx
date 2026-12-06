"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { updateAppSetting } from "@/app/actions/settings";

/** Admin checkbox bound to an on/off AppSetting ("true" / "false"), saved as soon as it's clicked. */
export function SettingToggle({
  settingKey,
  enabled,
  label,
  onText,
  offText,
}: {
  settingKey: string;
  enabled: boolean;
  label: string;
  onText: string;
  offText: string;
}) {
  const router = useRouter();
  const [checked, setChecked] = useState(enabled);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="mt-4 rounded-xl border border-navy-100 bg-white px-4 py-3 shadow-sm">
      <label className="flex cursor-pointer items-start gap-3">
        <input
          type="checkbox"
          checked={checked}
          disabled={pending}
          onChange={(e) => {
            const next = e.target.checked;
            setChecked(next);
            setError(null);
            startTransition(async () => {
              const res = await updateAppSetting(settingKey, next ? "true" : "false");
              if (!res.ok) {
                setChecked(!next);
                setError(res.error ?? "Could not save the setting.");
              }
              router.refresh();
            });
          }}
          className="mt-0.5 h-4 w-4 rounded border-navy-300 accent-navy-900"
        />
        <span className="text-sm">
          <span className="font-medium text-navy-900">
            {label} {pending && <span className="text-xs text-navy-500">(saving…)</span>}
          </span>
          <span className="mt-0.5 block text-navy-500">{checked ? onText : offText}</span>
        </span>
      </label>
      {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
    </div>
  );
}
