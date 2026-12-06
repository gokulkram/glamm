import { NextResponse, type NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getConversation, isTyping } from "@/lib/chat";

export async function GET(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Login required." }, { status: 401 });

  const otherUserId = new URL(request.url).searchParams.get("with");
  if (!otherUserId) return NextResponse.json({ error: "Missing 'with' parameter." }, { status: 400 });

  try {
    const [messages, otherIsTyping] = await Promise.all([
      getConversation(session.user.id, otherUserId),
      isTyping(session.user.id, otherUserId),
    ]);
    return NextResponse.json({
      isTyping: otherIsTyping,
      messages: messages.map((m) => ({
        id: m.id,
        senderId: m.senderId,
        type: m.type,
        body: m.body,
        attachmentUrl: m.attachmentUrl,
        durationSec: m.durationSec,
        createdAt: m.createdAt.toISOString(),
        editedAt: m.editedAt?.toISOString() ?? null,
        isDeleted: m.isDeleted,
        isForwarded: m.isForwarded,
        pinnedAt: m.pinnedAt?.toISOString() ?? null,
        starredByMe: m.starredByMe,
        reactions: m.reactions,
        replyTo: m.replyTo,
        read: m.read,
      })),
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not load conversation." },
      { status: 403 },
    );
  }
}
