import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { Cake } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { getChatContacts } from "@/lib/chat";
import { daysUntilNextBirthday, formatBirthdayDate } from "@/lib/birthdays";
import { FriendsSubNav } from "@/components/chat/friends-sub-nav";

const DEFAULT_AVATAR = "/avatars/default-avatar.svg";

export default async function BirthdayRemindersPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/dashboard/friends/birthdays");
  if (session.user.role !== "MEMBER") redirect("/dashboard");

  const contacts = await getChatContacts(session.user.id);
  const birthdays = contacts
    .filter((c) => c.friendStatus === "friends")
    .filter((c): c is typeof c & { dateOfBirth: string } => !!c.dateOfBirth)
    .map((c) => ({ ...c, daysUntil: daysUntilNextBirthday(c.dateOfBirth) }))
    .sort((a, b) => a.daysUntil - b.daysUntil);

  return (
    <div className="w-full px-4 py-12 sm:px-6 lg:px-10">
      <h1 className="text-2xl font-semibold text-navy-900">Friends</h1>
      <p className="mt-1 text-sm text-navy-600">Upcoming birthdays among friends who&apos;ve shared their date of birth.</p>

      <div className="mt-6">
        <FriendsSubNav />
      </div>

      {birthdays.length === 0 ? (
        <p className="mt-6 text-sm text-navy-500">
          No birthdays to show yet — friends need to add their date of birth on their Profile page.
        </p>
      ) : (
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {birthdays.map((c) => (
            <div key={c.userId} className="flex items-center gap-3 rounded-xl border border-navy-100 bg-white p-4 shadow-sm">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={c.photoUrl ?? DEFAULT_AVATAR}
                alt=""
                className="h-12 w-12 rounded-full object-cover ring-2 ring-gray-300"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-navy-900">{c.name}</p>
                <p className="font-mono text-xs text-navy-400">{c.memberId}</p>
              </div>
              <div className="flex shrink-0 items-center gap-1.5 rounded-full bg-purple-50 px-2.5 py-1 text-xs font-medium text-purple-700">
                <Cake size={13} />
                {c.daysUntil === 0 ? "Today!" : c.daysUntil === 1 ? "Tomorrow" : formatBirthdayDate(c.dateOfBirth)}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
