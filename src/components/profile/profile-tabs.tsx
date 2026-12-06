"use client";

import { useState } from "react";
import {
  UserRound,
  HeartHandshake,
  Phone,
  GraduationCap,
  Landmark,
  Briefcase,
  Palette,
  Trophy,
  FileCheck2,
  History,
  Settings,
  Droplet,
} from "lucide-react";

// Icons are looked up by name here (functions can't be passed from the server page).
const ICONS = {
  personal: UserRound,
  nominee: HeartHandshake,
  "blood-group": Droplet,
  contact: Phone,
  education: GraduationCap,
  bank: Landmark,
  job: Briefcase,
  hobby: Palette,
  sports: Trophy,
  kyc: FileCheck2,
  "login-history": History,
  settings: Settings,
} as const;

// Full class strings (Tailwind needs them written out): active pill, icon colour, content accent bar.
const COLORS = {
  personal: { active: "from-indigo-600 to-violet-600", icon: "text-indigo-500", bar: "from-indigo-500 to-violet-500" },
  nominee: { active: "from-rose-500 to-pink-600", icon: "text-rose-500", bar: "from-rose-500 to-pink-500" },
  "blood-group": { active: "from-red-500 to-rose-600", icon: "text-red-500", bar: "from-red-500 to-rose-500" },
  contact: { active: "from-sky-500 to-cyan-600", icon: "text-sky-500", bar: "from-sky-500 to-cyan-500" },
  education: { active: "from-amber-500 to-orange-500", icon: "text-amber-500", bar: "from-amber-400 to-orange-500" },
  bank: { active: "from-emerald-500 to-teal-600", icon: "text-emerald-500", bar: "from-emerald-500 to-teal-500" },
  job: { active: "from-violet-600 to-purple-600", icon: "text-violet-500", bar: "from-violet-500 to-purple-500" },
  hobby: { active: "from-pink-500 to-fuchsia-600", icon: "text-pink-500", bar: "from-pink-500 to-fuchsia-500" },
  sports: { active: "from-lime-500 to-green-600", icon: "text-lime-600", bar: "from-lime-500 to-green-500" },
  kyc: { active: "from-cyan-500 to-blue-600", icon: "text-cyan-600", bar: "from-cyan-500 to-blue-500" },
  "login-history": { active: "from-slate-600 to-slate-800", icon: "text-slate-500", bar: "from-slate-500 to-slate-700" },
  settings: { active: "from-purple-600 to-indigo-700", icon: "text-purple-500", bar: "from-purple-500 to-indigo-600" },
} as const;

const FALLBACK = { active: "from-navy-900 to-indigo-800", icon: "text-navy-500", bar: "from-navy-900 to-indigo-800" };

export type ProfileTab = {
  key: string;
  label: string;
  content: React.ReactNode;
};

export function ProfileTabs({ tabs, initialKey }: { tabs: ProfileTab[]; initialKey?: string }) {
  // initialKey (e.g. from /dashboard/profile?tab=settings) opens that tab first, when it exists.
  const [activeKey, setActiveKey] = useState(
    initialKey && tabs.some((t) => t.key === initialKey) ? initialKey : tabs[0]?.key,
  );
  const active = tabs.find((t) => t.key === activeKey) ?? tabs[0];
  const activeColor = COLORS[active?.key as keyof typeof COLORS] ?? FALLBACK;

  return (
    <div className="mt-6">
      {/* Wraps onto more lines when there isn't room, so every tab stays visible (no cut-off, no scrollbar). */}
      <div className="flex flex-wrap gap-2">
        {tabs.map((tab) => {
          const isActive = active?.key === tab.key;
          const Icon = ICONS[tab.key as keyof typeof ICONS];
          const color = COLORS[tab.key as keyof typeof COLORS] ?? FALLBACK;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveKey(tab.key)}
              className={`flex items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-2 text-sm font-medium transition-all ${
                isActive
                  ? `bg-gradient-to-r ${color.active} text-white shadow-md`
                  : "border border-navy-100 bg-white text-navy-600 shadow-sm hover:-translate-y-0.5 hover:border-navy-200 hover:text-navy-900"
              }`}
            >
              {Icon && <Icon size={15} className={isActive ? "text-white" : color.icon} />}
              {tab.label}
            </button>
          );
        })}
      </div>

      <div className="mt-3 overflow-hidden rounded-2xl border border-navy-100 bg-white shadow-premium">
        <div className={`h-1.5 bg-gradient-to-r ${activeColor.bar}`} />
        <div className="p-6 sm:p-8">{active?.content}</div>
      </div>
    </div>
  );
}
