import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getChatContacts } from "@/lib/chat";
import { daysUntilNextBirthday, formatBirthdayDate } from "@/lib/birthdays";
import { getUnreadNotificationCount } from "@/lib/notifications";
import { getUnreadChats } from "@/lib/notification-center";
import { FriendsSubNav } from "@/components/chat/friends-sub-nav";
import { SocialHub } from "@/components/chat/social-hub";
import { MemberPageShell } from "@/components/dashboard/member-page-shell";

const DEFAULT_AVATAR = "/avatars/default-avatar.svg";
const UPCOMING_WINDOW_DAYS = 30;

export default async function FriendsHomePage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/dashboard/friends");
  if (session.user.role !== "MEMBER") redirect("/dashboard");

  const [contacts, placement, unreadNotifications] = await Promise.all([
    getChatContacts(session.user.id),
    prisma.treePlacement.findUnique({ where: { userId: session.user.id } }),
    getUnreadNotificationCount(session.user.id),
  ]);
  const unreadMessages = (await getUnreadChats(session.user.id, contacts)).reduce((sum, c) => sum + c.count, 0);

  const friends = contacts.filter((c) => c.friendStatus === "friends");
  const incomingRequests = contacts.filter((c) => c.friendStatus === "pending_incoming");
  const suggestions = contacts.filter((c) => c.friendStatus === "none");
  const upcomingBirthdays = friends
    .filter((c): c is typeof c & { dateOfBirth: string } => !!c.dateOfBirth)
    .map((c) => ({ ...c, daysUntil: daysUntilNextBirthday(c.dateOfBirth) }))
    .filter((c) => c.daysUntil <= UPCOMING_WINDOW_DAYS)
    .sort((a, b) => a.daysUntil - b.daysUntil);

  return (
    <MemberPageShell
      name={session.user.name}
      memberId={session.user.memberId}
      isMember
      level={placement?.level ?? null}
      teamContacts={contacts}
    >
      <h1 className="text-2xl font-semibold text-navy-900">Friends</h1>
      <p className="mt-1 text-sm text-navy-600">
        Browse photos of your sponsor, your downline, and anyone company-wide who allows it.
      </p>

      <div className="mt-6">
        <FriendsSubNav />
      </div>

      {/* One place for the counts: the Social Hub tiles (no separate stat cards repeating them). */}
      <div className="mt-6">
        <SocialHub
          friendCount={friends.length}
          requestCount={incomingRequests.length}
          suggestionCount={suggestions.length}
          birthdayCount={upcomingBirthdays.length}
          notificationCount={unreadNotifications + unreadMessages}
        />
      </div>

      {incomingRequests.length > 0 && (
        <div className="mt-10">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-navy-900">Friend requests</h2>
            <Link href="/dashboard/friends/requests" className="text-sm font-medium text-navy-700 underline">
              See all
            </Link>
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {incomingRequests.slice(0, 3).map((c) => (
              <PreviewRow key={c.userId} name={c.name} memberId={c.memberId} photoUrl={c.photoUrl} />
            ))}
          </div>
        </div>
      )}

      {upcomingBirthdays.length > 0 && (
        <div className="mt-10">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-navy-900">Upcoming birthdays</h2>
            <Link href="/dashboard/friends/birthdays" className="text-sm font-medium text-navy-700 underline">
              See all
            </Link>
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {upcomingBirthdays.slice(0, 3).map((c) => (
              <PreviewRow
                key={c.userId}
                name={c.name}
                memberId={c.memberId}
                photoUrl={c.photoUrl}
                detail={c.daysUntil === 0 ? "Today!" : formatBirthdayDate(c.dateOfBirth)}
              />
            ))}
          </div>
        </div>
      )}

      {suggestions.length > 0 && (
        <div className="mt-10">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-navy-900">People you may know</h2>
            <Link href="/dashboard/friends/suggestions" className="text-sm font-medium text-navy-700 underline">
              See all
            </Link>
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {suggestions.slice(0, 3).map((c) => (
              <PreviewRow key={c.userId} name={c.name} memberId={c.memberId} photoUrl={c.photoUrl} />
            ))}
          </div>
        </div>
      )}
    </MemberPageShell>
  );
}

function PreviewRow({
  name,
  memberId,
  photoUrl,
  detail,
}: {
  name: string;
  memberId: string;
  photoUrl: string | null;
  detail?: string;
}) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-navy-100 bg-white p-3 shadow-sm">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={photoUrl ?? DEFAULT_AVATAR} alt="" className="h-10 w-10 rounded-full object-cover ring-2 ring-gray-300" />
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold text-navy-900">{name}</p>
        <p className="font-mono text-xs text-navy-400">{memberId}</p>
        {detail && <p className="text-xs font-medium text-purple-600">{detail}</p>}
      </div>
    </div>
  );
}
