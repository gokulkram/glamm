import { NextResponse, type NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getNodeWithChildren, isWithinSubtree, findPlacementByMemberId, searchMyNetwork } from "@/lib/tree/view";
import { searchNetwork } from "@/lib/tree/network-search";

export async function GET(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Login required." }, { status: 401 });

  const isAdmin = session.user.role === "SUPER_ADMIN";
  const viewerPlacement = await prisma.treePlacement.findUnique({
    where: { userId: session.user.id },
  });

  const url = new URL(request.url);
  const search = url.searchParams.get("search");
  const q = url.searchParams.get("q");
  let nodeId = url.searchParams.get("nodeId");

  if (search) {
    const found = await findPlacementByMemberId(search);
    if (!found) return NextResponse.json({ error: "No member found with that ID." }, { status: 404 });
    nodeId = found.id;
  }

  if (q) {
    const matches = isAdmin
      ? (await searchNetwork(q)).map((m) => ({ memberId: m.memberId, displayName: m.name, status: m.status }))
      : await searchMyNetwork(session.user.id, q);

    if (matches.length === 0) {
      return NextResponse.json({ error: "No member found matching that name, ID, or mobile number." }, { status: 404 });
    }
    if (matches.length > 1) {
      return NextResponse.json({ multiple: true, matches });
    }
    const found = await findPlacementByMemberId(matches[0]!.memberId);
    if (!found) return NextResponse.json({ error: "No member found with that ID." }, { status: 404 });
    nodeId = found.id;
  }

  if (!nodeId) {
    if (!viewerPlacement) {
      return NextResponse.json({ error: "You don't have a tree placement yet." }, { status: 404 });
    }
    nodeId = viewerPlacement.id;
  }

  if (!isAdmin) {
    if (!viewerPlacement) {
      return NextResponse.json({ error: "You don't have a tree placement yet." }, { status: 403 });
    }
    const allowed = await isWithinSubtree(viewerPlacement.id, nodeId);
    if (!allowed) {
      return NextResponse.json({ error: "You can only view your own downline." }, { status: 403 });
    }
  }

  const result = await getNodeWithChildren(nodeId, session.user.id);
  if (!result) return NextResponse.json({ error: "Node not found." }, { status: 404 });

  return NextResponse.json(result);
}
