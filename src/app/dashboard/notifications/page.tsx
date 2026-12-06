import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { Bell, MessageCircle, Cake, ChevronRight } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getChatContacts } from "@/lib/chat";
import { formatBirthdayDate } from "@/lib/birthdays";
import { getRecentNotifications, notificationLink } from "@/lib/notifications";
import { getUnreadChats, getBirthdayNotices, NOTIFICATION_PAGE_LIMIT } from "@/lib/notification-center";
import { MemberPageShell } from "@/components/dashboard/member-page-shell";
import { FriendsSubNav } from "@/components/chat/friends-sub-nav";
import { MarkNotificationsRead } from "@/components/dashboard/mark-notifications-read";

const DEFAULT_AVATAR = "/avatars/default-avatar.svg";

function when(d: Date): string {
  const minutes = Math.floor((Date.now() - d.getTime()) / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export default async function NotificationsPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/dashboard/notifications");
  if (session.user.role !== "MEMBER") redirect("/dashboard");
  const userId = session.user.id;

  const [contacts, placement, notifications] = await Promise.all([
    getChatContacts(userId),
    prisma.treePlacement.findUnique({ where: { userId } }),
    getRecentNotifications(userId, NOTIFICATION_PAGE_LIMIT),
  ]);
  const [unreadChats, birthdays] = await Promise.all([getUnreadChats(userId, contacts), getBirthdayNotices(contacts)]);
  const hasUnread = notifications.some((n) => n.readAt === null);
  const unreadMessages = unreadChats.reduce((sum, c) => sum + c.count, 0);

  return (
    <MemberPageShell
      name={session.user.name}
      memberId={session.user.memberId}
      isMember
      level={placement?.level ?? null}
      teamContacts={contacts}
    >
      <MarkNotificationsRead hasUnread={hasUnread} />

      <h1 className="flex items-center gap-2 text-2xl font-semibold text-navy-900">
        <Bell size={22} className="text-rose-500" />
        Notifications
      </h1>
      <p className="mt-1 text-sm text-navy-600">Friend requests, messages, birthdays and updates in one place.</p>

      <div className="mt-6">
        <FriendsSubNav />
      </div>

      {/* Unread messages */}
      <section className="mt-8">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-navy-900">
          <MessageCircle size={18} className="text-blue-600" />
          Unread messages
          {unreadMessages > 0 && (
            <span className="rounded-full bg-blue-100 px-2 py-0.5 text-xs font-semibold text-blue-700">{unreadMessages}</span>
          )}
        </h2>
        {unreadChats.length === 0 ? (
          <p className="mt-2 text-sm text-navy-400">You&apos;re all caught up.</p>
        ) : (
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {unreadChats.map((c) => (
              <Link
                key={c.userId}
                href={`/dashboard/chat?with=${c.userId}`}
                className="flex items-center gap-3 rounded-xl border border-blue-100 bg-blue-50/50 p-3 shadow-sm hover:bg-blue-50"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={c.photoUrl ?? DEFAULT_AVATAR} alt="" className="h-10 w-10 rounded-full object-cover ring-2 ring-blue-200" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-navy-900">{c.name}</p>
                  <p className="text-xs text-blue-700">
                    {c.count} new message{c.count === 1 ? "" : "s"} · {when(c.lastAt)}
                  </p>
                </div>
                <ChevronRight size={16} className="text-navy-300" />
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Birthdays */}
      {birthdays.length > 0 && (
        <section className="mt-8">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-navy-900">
            <Cake size={18} className="text-purple-600" />
            Friends&apos; birthdays
          </h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {birthdays.map((b) => (
              <Link
                key={b.userId}
                href={`/dashboard/chat?with=${b.userId}`}
                className="flex items-center gap-3 rounded-xl border border-purple-100 bg-purple-50/50 p-3 shadow-sm hover:bg-purple-50"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={b.photoUrl ?? DEFAULT_AVATAR} alt="" className="h-10 w-10 rounded-full object-cover ring-2 ring-purple-200" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-navy-900">{b.name}</p>
                  <p className="text-xs font-medium text-purple-700">
                    {b.daysUntil === 0
                      ? "Birthday today! Send your wishes 🎉"
                      : b.daysUntil === 1
                        ? `Birthday tomorrow (${formatBirthdayDate(b.dateOfBirth)})`
                        : `Birthday in ${b.daysUntil} days (${formatBirthdayDate(b.dateOfBirth)})`}
                  </p>
                </div>
                <ChevronRight size={16} className="text-navy-300" />
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Stored notifications */}
      <section className="mt-8">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-navy-900">
          <Bell size={18} className="text-rose-500" />
          All notifications
        </h2>
        {notifications.length === 0 ? (
          <p className="mt-2 text-sm text-navy-400">No notifications yet.</p>
        ) : (
          <ul className="mt-3 divide-y divide-navy-50 overflow-hidden rounded-2xl border border-navy-100 bg-white shadow-sm">
            {notifications.map((n) => {
              const href = notificationLink(n);
              const isNew = n.readAt === null;
              const body = (
                <div className={`flex items-start gap-3 px-4 py-3 ${isNew ? "bg-rose-50/40" : ""}`}>
                  <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${isNew ? "bg-rose-500" : "bg-transparent"}`} />
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-2 text-sm font-semibold text-navy-900">
                      {n.title}
                      {isNew && (
                        <span className="rounded-full bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-rose-700">New</span>
                      )}
                    </p>
                    <p className="mt-0.5 text-sm text-navy-600">{n.message}</p>
                    <p className="mt-1 text-xs text-navy-400">{when(n.createdAt)}</p>
                  </div>
                  {href && <ChevronRight size={16} className="mt-1 shrink-0 text-navy-300" />}
                </div>
              );
              return (
                <li key={n.id}>
                  {href ? (
                    <Link href={href} className="block hover:bg-navy-50">
                      {body}
                    </Link>
                  ) : (
                    body
                  )}
                </li>
              );
            })}
          </ul>
        )}
        {notifications.length === NOTIFICATION_PAGE_LIMIT && (
          <p className="mt-2 text-xs text-navy-400">Showing your latest {NOTIFICATION_PAGE_LIMIT} notifications.</p>
        )}
      </section>
    </MemberPageShell>
  );
}
