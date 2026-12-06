import Link from "next/link";
import {
  MessageCircle,
  Users,
  UsersRound,
  Video,
  UserPlus,
  Smile,
  Bell,
  Settings,
  type LucideIcon,
} from "lucide-react";

type HubOption = {
  label: string;
  description: string;
  icon: LucideIcon;
  /** Tile, icon and text colours (full class strings so Tailwind keeps them). */
  tone: { tile: string; icon: string; text: string };
  /** Where the tile goes; omitted while the feature isn't built yet ("Coming soon"). */
  href?: string;
  /** A small red badge on the tile (e.g. new friend requests). */
  count?: number;
  /** A big number shown on the tile (e.g. how many friends). */
  value?: number;
};

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/**
 * The Social Hub on the Friends page: one tile per social feature. Tiles for
 * features that exist link to them; the rest show "Coming soon" rather than a
 * dead link.
 */
export function SocialHub({
  friendCount,
  requestCount,
  suggestionCount,
  birthdayCount,
  notificationCount,
}: {
  friendCount: number;
  requestCount: number;
  suggestionCount: number;
  /** Friends' birthdays in the next 30 days. */
  birthdayCount: number;
  /** Unread notifications plus unread chat messages. */
  notificationCount: number;
}) {
  const options: HubOption[] = [
    {
      label: "Messages & Chats",
      description: "Chat one-to-one, send photos and voice notes",
      icon: MessageCircle,
      tone: { tile: "bg-blue-50 hover:bg-blue-100", icon: "text-blue-600", text: "text-blue-800" },
      href: "/dashboard/chat",
    },
    {
      label: "Friends & Followers",
      description: `${plural(friendCount, "friend", "friends")} · ${plural(requestCount, "request", "requests")} · ${plural(birthdayCount, "birthday", "birthdays")} this month`,
      icon: Users,
      tone: { tile: "bg-pink-50 hover:bg-pink-100", icon: "text-pink-600", text: "text-pink-800" },
      href: requestCount > 0 ? "/dashboard/friends/requests" : "/dashboard/friends/all",
      count: requestCount,
      value: friendCount,
    },
    {
      label: "Communities & Groups",
      description: "Group chats with your team",
      icon: UsersRound,
      tone: { tile: "bg-violet-50", icon: "text-violet-500", text: "text-violet-800" },
    },
    {
      label: "Voice & Video Calls",
      description: "Call your friends and team",
      icon: Video,
      tone: { tile: "bg-emerald-50", icon: "text-emerald-600", text: "text-emerald-800" },
    },
    {
      label: "People You May Know",
      description: plural(suggestionCount, "suggestion", "suggestions"),
      icon: UserPlus,
      tone: { tile: "bg-amber-50 hover:bg-amber-100", icon: "text-amber-600", text: "text-amber-800" },
      href: "/dashboard/friends/suggestions",
      value: suggestionCount,
    },
    {
      label: "Stickers & Emojis",
      description: "Emojis and reactions in your chats",
      icon: Smile,
      tone: { tile: "bg-yellow-50 hover:bg-yellow-100", icon: "text-yellow-600", text: "text-yellow-800" },
      href: "/dashboard/chat",
    },
    {
      label: "Notifications",
      description: "Requests, messages and birthdays in one place",
      icon: Bell,
      tone: { tile: "bg-rose-50 hover:bg-rose-100", icon: "text-rose-500", text: "text-rose-800" },
      href: "/dashboard/notifications",
      count: notificationCount,
    },
    {
      label: "Chat Settings",
      description: "Online status, read receipts, who can message you",
      icon: Settings,
      tone: { tile: "bg-slate-100 hover:bg-slate-200", icon: "text-slate-600", text: "text-slate-800" },
      href: "/dashboard/profile?tab=settings",
    },
  ];

  return (
    <section className="rounded-2xl border border-navy-100 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-bold uppercase tracking-wide text-navy-900">Social Hub</h2>
        <span className="rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-semibold text-green-700">Online</span>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {options.map((o) => {
          const body = (
            <>
              {o.count ? (
                <span className="absolute right-2 top-2 flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">
                  {o.count > 9 ? "9+" : o.count}
                </span>
              ) : null}
              <o.icon size={24} className={o.tone.icon} />
              <span className={`mt-2 text-sm font-semibold ${o.tone.text}`}>{o.label}</span>
              {o.value !== undefined && <span className="text-2xl font-bold leading-tight text-navy-900">{o.value}</span>}
              <span className="mt-0.5 text-[11px] leading-tight text-navy-500">{o.description}</span>
              {!o.href && (
                <span className="mt-1.5 rounded-full bg-white/80 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-navy-400">
                  Coming soon
                </span>
              )}
            </>
          );
          const cls = `relative flex flex-col items-center rounded-xl px-3 py-4 text-center transition-colors ${o.tone.tile}`;
          return o.href ? (
            <Link key={o.label} href={o.href} className={cls}>
              {body}
            </Link>
          ) : (
            <div key={o.label} className={`${cls} cursor-default opacity-80`} aria-disabled="true">
              {body}
            </div>
          );
        })}
      </div>
    </section>
  );
}
