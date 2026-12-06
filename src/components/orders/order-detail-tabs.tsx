"use client";

import { useState, type ReactNode } from "react";
import { Package, ListTree, GitBranch } from "lucide-react";

// Icons must be looked up from a client-side map by name, not passed as
// component references from a server page — functions aren't serializable
// across the server/client boundary in the App Router.
const ICONS = { Package, ListTree, GitBranch };
export type OrderTabIcon = keyof typeof ICONS;

export type OrderDetailTab = { key: string; label: string; icon: OrderTabIcon; content: ReactNode };

export function OrderDetailTabs({ tabs }: { tabs: OrderDetailTab[] }) {
  const [activeKey, setActiveKey] = useState<string | null>(null);

  if (tabs.length === 0) return null;

  return (
    <div className="mt-8">
      <div className="flex flex-wrap gap-2">
        {tabs.map((tab) => {
          const Icon = ICONS[tab.icon];
          const active = activeKey === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveKey(active ? null : tab.key)}
              className={`flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition-colors ${
                active
                  ? "border-navy-900 bg-navy-900 text-white shadow-sm"
                  : "border-navy-200 text-navy-700 hover:bg-navy-50"
              }`}
            >
              <Icon size={16} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {tabs.map((tab) =>
        activeKey === tab.key ? (
          <div key={tab.key} className="mt-4 animate-scale-in">
            {tab.content}
          </div>
        ) : null
      )}
    </div>
  );
}
