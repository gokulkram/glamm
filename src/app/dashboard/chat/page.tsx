import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getChatContacts } from "@/lib/chat";
import { ChatPanel } from "@/components/chat/chat-panel";

export default async function ChatPage({
  searchParams,
}: {
  searchParams: Promise<{ with?: string }>;
}) {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/dashboard/chat");
  if (session.user.role !== "MEMBER") redirect("/dashboard");

  const { with: initialWith } = await searchParams;
  const contacts = await getChatContacts(session.user.id);

  return (
    <div className="w-full px-4 py-12 sm:px-6 lg:px-10">
      <h1 className="text-2xl font-semibold text-navy-900">Chat</h1>
      <p className="mt-1 text-sm text-navy-600">
        Connect with your sponsor or anyone in your own downline. Send a friend request — once
        they accept, you can chat.
      </p>

      <div className="mt-6 rounded-xl border border-navy-100 bg-white shadow-sm">
        <ChatPanel contacts={contacts} initialWith={initialWith} currentUserId={session.user.id} />
      </div>
    </div>
  );
}
