import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { recordHeartbeat } from "@/lib/chat";

export async function POST() {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Login required." }, { status: 401 });

  await recordHeartbeat(session.user.id);
  return NextResponse.json({ ok: true });
}
