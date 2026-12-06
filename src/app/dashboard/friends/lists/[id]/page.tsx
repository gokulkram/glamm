import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import { getServerSession } from "next-auth";
import { ArrowLeft } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getChatContacts } from "@/lib/chat";
import { getFriendListWithMembers } from "@/lib/friend-lists";
import { AddToListForm, RemoveFromListButton } from "@/components/chat/friend-list-manager";
import { MemberPageShell } from "@/components/dashboard/member-page-shell";

const DEFAULT_AVATAR = "/avatars/default-avatar.svg";

export default async function FriendListDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getServerSession(authOptions);
  if (!session) redirect(`/login?callbackUrl=/dashboard/friends/lists/${id}`);
  if (session.user.role !== "MEMBER") redirect("/dashboard");

  const list = await getFriendListWithMembers(session.user.id, id);
  if (!list) notFound();

  const [contacts, placement] = await Promise.all([
    getChatContacts(session.user.id),
    prisma.treePlacement.findUnique({ where: { userId: session.user.id } }),
  ]);
  const friends = contacts.filter((c) => c.friendStatus === "friends");
  const memberIds = new Set(list.members.map((m) => m.userId));
  const candidates = friends.filter((f) => !memberIds.has(f.userId));

  return (
    <MemberPageShell
      name={session.user.name}
      memberId={session.user.memberId}
      isMember
      level={placement?.level ?? null}
      teamContacts={contacts}
    >
      <Link href="/dashboard/friends/lists" className="flex items-center gap-1.5 text-sm font-medium text-navy-600 hover:text-navy-900">
        <ArrowLeft size={14} />
        Back to lists
      </Link>

      <h1 className="mt-3 text-2xl font-semibold text-navy-900">{list.name}</h1>
      <p className="mt-1 text-sm text-navy-600">
        {list.members.length} member{list.members.length === 1 ? "" : "s"}
      </p>

      <div className="mt-6 max-w-lg">
        <AddToListForm listId={list.id} candidates={candidates} />
      </div>

      {list.members.length === 0 ? (
        <p className="mt-6 text-sm text-navy-500">No one in this list yet.</p>
      ) : (
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {list.members.map((member) => (
            <div key={member.userId} className="flex items-center gap-3 rounded-xl border border-navy-100 bg-white p-3 shadow-sm">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={member.photoUrl ?? DEFAULT_AVATAR}
                alt=""
                className="h-10 w-10 rounded-full object-cover ring-2 ring-gray-300"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-navy-900">{member.name}</p>
                <p className="font-mono text-xs text-navy-400">{member.memberId}</p>
              </div>
              <RemoveFromListButton listId={list.id} friendUserId={member.userId} />
            </div>
          ))}
        </div>
      )}
    </MemberPageShell>
  );
}
