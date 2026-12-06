"use client";

import { useState } from "react";

export type ProfileTab = {
  key: string;
  label: string;
  content: React.ReactNode;
};

export function ProfileTabs({ tabs }: { tabs: ProfileTab[] }) {
  const [activeKey, setActiveKey] = useState(tabs[0]?.key);
  const active = tabs.find((t) => t.key === activeKey) ?? tabs[0];

  return (
    <div>
      <div className="mt-6 flex gap-1 overflow-x-auto border-b border-navy-100">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveKey(tab.key)}
            className={`shrink-0 whitespace-nowrap border-b-2 px-4 py-2 text-sm font-medium transition-colors ${
              active?.key === tab.key
                ? "border-navy-900 text-navy-900"
                : "border-transparent text-navy-500 hover:text-navy-800"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="mt-6">{active?.content}</div>
    </div>
  );
}
