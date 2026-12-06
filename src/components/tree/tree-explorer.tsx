"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { Search, X, Plus, Minus, Users, UserPlus, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ChatPopup } from "@/components/chat/chat-popup";

const MAX_CHILDREN_PER_NODE = 3;

export type TreeSearchMatch = { memberId: string; displayName: string; status: string };

export type TreeNodeView = {
  placementId: string;
  userId: string;
  memberId: string;
  displayName: string;
  photoUrl: string;
  status: string;
  level: number;
  position: number;
  childCount: number;
  canExpand: boolean;
};

const STATUS_STYLES: Record<string, { badge: string; ring: string }> = {
  ACTIVE: { badge: "bg-green-100 text-green-700", ring: "ring-green-300" },
  PENDING: { badge: "bg-gold-100 text-gold-700", ring: "ring-gold-300" },
  SUSPENDED: { badge: "bg-red-100 text-red-700", ring: "ring-red-300" },
  INACTIVE: { badge: "bg-navy-100 text-navy-600", ring: "ring-navy-200" },
};

// Cycled by level to give each generation a distinct, vibrant accent.
const LEVEL_ACCENTS = [
  "from-blue-500 to-indigo-500",
  "from-teal-500 to-emerald-500",
  "from-pink-500 to-rose-500",
  "from-amber-500 to-orange-500",
  "from-purple-500 to-violet-500",
];

function levelAccent(level: number) {
  return LEVEL_ACCENTS[level % LEVEL_ACCENTS.length];
}

function statusStyle(status: string) {
  return STATUS_STYLES[status] ?? STATUS_STYLES.INACTIVE!;
}

function NodeCard({
  node,
  size = "md",
  canToggle,
  expanded,
  onToggle,
  pending,
  viewerUserId,
  onOpenChat,
}: {
  node: TreeNodeView;
  size?: "lg" | "md";
  canToggle: boolean;
  expanded: boolean;
  onToggle: () => void;
  pending: boolean;
  viewerUserId?: string;
  onOpenChat?: (node: TreeNodeView) => void;
}) {
  const { badge, ring } = statusStyle(node.status);
  const isLg = size === "lg";
  const showChat = viewerUserId !== undefined && node.userId !== viewerUserId;

  return (
    <div
      className={`relative flex flex-col items-center rounded-2xl border border-navy-100 bg-white shadow-sm transition-shadow hover:shadow-md ${
        isLg ? "w-48 p-5" : "w-36 p-3"
      }`}
    >
      <div className={`h-1.5 w-10 rounded-full bg-gradient-to-r ${levelAccent(node.level)} ${isLg ? "mb-3" : "mb-2"}`} />
      <div className="relative">
        <div className={`overflow-hidden rounded-full ring-2 ${ring} ${isLg ? "h-16 w-16" : "h-11 w-11"}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={node.photoUrl} alt="" className="h-full w-full object-cover" />
        </div>
        {showChat && (
          <button
            type="button"
            onClick={() => onOpenChat?.(node)}
            aria-label={`Chat with ${node.displayName}`}
            title={`Chat with ${node.displayName}`}
            className={`absolute -bottom-1 -right-1 flex items-center justify-center rounded-full border-2 border-white bg-indigo-600 text-white shadow-sm hover:bg-indigo-700 ${
              isLg ? "h-6 w-6" : "h-5 w-5"
            }`}
          >
            <MessageCircle size={isLg ? 12 : 10} />
          </button>
        )}
      </div>
      <p className={`mt-2 truncate text-center font-semibold text-navy-900 ${isLg ? "text-sm" : "text-xs"}`} style={{ maxWidth: "100%" }}>
        {node.displayName}
      </p>
      <p className="font-mono text-[10px] text-navy-400">{node.memberId}</p>
      <span className={`mt-1 rounded-full px-2 py-0.5 text-[10px] font-medium ${badge}`}>{node.status}</span>

      <div className="mt-2 flex items-center gap-1 text-[10px] text-navy-400">
        <Users size={10} />
        {node.childCount}/3
      </div>

      {canToggle ? (
        <button
          type="button"
          onClick={onToggle}
          aria-label={expanded ? "Collapse" : "Expand"}
          className="absolute -bottom-3 flex h-6 w-6 items-center justify-center rounded-full border border-navy-200 bg-white text-navy-600 shadow-sm hover:bg-navy-50"
        >
          {pending ? (
            <span className="h-2 w-2 animate-pulse rounded-full bg-navy-400" />
          ) : expanded ? (
            <Minus size={12} />
          ) : (
            <Plus size={12} />
          )}
        </button>
      ) : (
        node.childCount < MAX_CHILDREN_PER_NODE && (
          <Link
            href={`/register/referral?ref=${node.memberId}`}
            aria-label="Add a member under this node"
            title="Add a member under this node"
            className="absolute -bottom-3 flex h-6 w-6 items-center justify-center rounded-full border border-green-300 bg-white text-green-600 shadow-sm hover:bg-green-50"
          >
            <UserPlus size={12} />
          </Link>
        )
      )}
    </div>
  );
}

function TreeNode({
  node,
  viewerUserId,
  onOpenChat,
}: {
  node: TreeNodeView;
  viewerUserId?: string;
  onOpenChat?: (node: TreeNodeView) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const [children, setChildren] = useState<TreeNodeView[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function toggleExpand() {
    if (expanded) {
      setExpanded(false);
      return;
    }
    setExpanded(true);
    if (children !== null) return;
    startTransition(async () => {
      setError(null);
      const res = await fetch(`/api/tree/node?nodeId=${node.placementId}`);
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not load this branch.");
        return;
      }
      setChildren(data.children);
    });
  }

  return (
    <div className="flex flex-col items-center">
      <NodeCard
        node={node}
        canToggle={node.canExpand}
        expanded={expanded}
        onToggle={toggleExpand}
        pending={pending}
        viewerUserId={viewerUserId}
        onOpenChat={onOpenChat}
      />

      {expanded && (
        <div className="mt-6 flex flex-col items-center">
          {error && <p className="mb-2 text-xs text-red-600">{error}</p>}
          {children && children.length === 0 && (
            <p className="text-xs text-navy-400">No placements under this member yet.</p>
          )}
          {children && children.length > 0 && (
            <div className="flex gap-6 border-t-2 border-navy-200 pt-6">
              {children.map((child) => (
                <div key={child.placementId} className="relative flex flex-col items-center">
                  <span className="absolute -top-6 left-1/2 h-6 w-px -translate-x-1/2 bg-navy-200" />
                  <TreeNode node={child} viewerUserId={viewerUserId} onOpenChat={onOpenChat} />
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function TreeExplorer({
  root,
  initialChildren,
  viewerUserId,
  initialFocusMemberId,
}: {
  /** Optional when `initialFocusMemberId` is given instead — e.g. opened in a modal with no "home" tree of its own. */
  root?: TreeNodeView;
  initialChildren?: TreeNodeView[];
  viewerUserId?: string;
  /** Pre-runs the member-ID search on mount — e.g. a "Filled" leg card linking straight to that member's own tree view. */
  initialFocusMemberId?: string;
}) {
  const [searchInput, setSearchInput] = useState(initialFocusMemberId ?? "");
  const [searchError, setSearchError] = useState<string | null>(null);
  const [matches, setMatches] = useState<TreeSearchMatch[] | null>(null);
  const [view, setView] = useState<{ root: TreeNodeView; children: TreeNodeView[] } | null>(null);
  const [pending, startTransition] = useTransition();
  const [chatTarget, setChatTarget] = useState<TreeNodeView | null>(null);

  function runSearchByMemberId(memberId: string) {
    setSearchError(null);
    setMatches(null);
    startTransition(async () => {
      const res = await fetch(`/api/tree/node?search=${encodeURIComponent(memberId)}`);
      const data = await res.json();
      if (!res.ok) {
        setSearchError(data.error ?? "Not found.");
        return;
      }
      // The API returns { node, children } (matching getNodeWithChildren),
      // not { root, children } — map it to what this component renders.
      setView({ root: data.node, children: data.children });
    });
  }

  function handleSearch() {
    const query = searchInput.trim();
    if (!query) return;
    setSearchError(null);
    setMatches(null);
    startTransition(async () => {
      const res = await fetch(`/api/tree/node?q=${encodeURIComponent(query)}`);
      const data = await res.json();
      if (!res.ok) {
        setSearchError(data.error ?? "Not found.");
        return;
      }
      if (data.multiple) {
        setMatches(data.matches);
        return;
      }
      setView({ root: data.node, children: data.children });
    });
  }

  function selectMatch(memberId: string) {
    runSearchByMemberId(memberId);
  }

  useEffect(() => {
    if (initialFocusMemberId) runSearchByMemberId(initialFocusMemberId);
    // Only ever run this for the member ID the page loaded with.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialFocusMemberId]);

  const shown = view ?? (root ? { root, children: initialChildren ?? [] } : null);

  return (
    <div>
      <div className="flex gap-2">
        <div className="relative flex-1 max-w-xs">
          <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-navy-400" />
          <input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
            placeholder="Search by Name, Member ID, or Mobile Number"
            className="w-full rounded-lg border border-navy-200 py-2 pl-9 pr-3 text-sm shadow-sm"
          />
        </div>
        <Button size="sm" onClick={handleSearch} disabled={pending || !searchInput}>
          Search
        </Button>
        {(view || matches) && root && (
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              setView(null);
              setMatches(null);
            }}
          >
            <X size={14} className="mr-1" />
            Reset
          </Button>
        )}
      </div>
      {searchError && <p className="mt-2 text-sm text-red-600">{searchError}</p>}

      {matches && (
        <div className="mt-3 max-w-md overflow-hidden rounded-lg border border-navy-100 bg-white shadow-sm">
          <p className="border-b border-navy-100 bg-navy-50 px-3 py-2 text-xs font-medium text-navy-500">
            {matches.length} matches — select one to view their tree
          </p>
          {matches.map((m) => (
            <button
              key={m.memberId}
              type="button"
              onClick={() => selectMatch(m.memberId)}
              className="flex w-full items-center justify-between gap-2 border-b border-navy-50 px-3 py-2 text-left text-sm last:border-b-0 hover:bg-navy-50"
            >
              <span className="font-medium text-navy-900">{m.displayName}</span>
              <span className="font-mono text-xs text-navy-400">{m.memberId}</span>
            </button>
          ))}
        </div>
      )}

      {!matches && (!shown ? (
        <p className="mt-8 text-center text-sm text-navy-500">{pending ? "Loading tree..." : "No tree data to show."}</p>
      ) : (
        <div className="mt-8 flex justify-center overflow-x-auto pb-4">
          <div className="flex flex-col items-center px-4">
            <NodeCard
              node={shown.root}
              size="lg"
              canToggle={false}
              expanded
              onToggle={() => {}}
              pending={false}
              viewerUserId={viewerUserId}
              onOpenChat={setChatTarget}
            />

            {shown.children.length === 0 ? (
              <p className="mt-6 text-sm text-navy-500">No placements under this member yet.</p>
            ) : (
              <div className="mt-6 flex gap-6 border-t-2 border-navy-200 pt-6">
                {shown.children.map((child) => (
                  <div key={child.placementId} className="relative flex flex-col items-center">
                    <span className="absolute -top-6 left-1/2 h-6 w-px -translate-x-1/2 bg-navy-200" />
                    <TreeNode node={child} viewerUserId={viewerUserId} onOpenChat={setChatTarget} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ))}

      {chatTarget && viewerUserId && (
        <ChatPopup
          userId={chatTarget.userId}
          name={chatTarget.displayName}
          memberId={chatTarget.memberId}
          photoUrl={chatTarget.photoUrl}
          currentUserId={viewerUserId}
          onClose={() => setChatTarget(null)}
        />
      )}
    </div>
  );
}
