"use client";

import { useState, useTransition } from "react";
import { updateAppSetting } from "@/app/actions/settings";
import { Button } from "@/components/ui/button";

export function SettingField({
  settingKey,
  label,
  defaultValue,
  placeholder,
}: {
  settingKey: string;
  label: string;
  defaultValue: string;
  placeholder?: string;
}) {
  const [value, setValue] = useState(defaultValue);
  const [saved, setSaved] = useState(false);
  const [pending, startTransition] = useTransition();

  return (
    <div>
      <label className="block text-sm font-medium text-navy-800">{label}</label>
      <div className="mt-1 flex gap-2">
        <input
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setSaved(false);
          }}
          placeholder={placeholder}
          className="w-full rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />
        <Button
          size="sm"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              await updateAppSetting(settingKey, value);
              setSaved(true);
            })
          }
        >
          {pending ? "Saving..." : saved ? "Saved" : "Save"}
        </Button>
      </div>
    </div>
  );
}
