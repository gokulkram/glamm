"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { User, UserPlus, Check, X as XIcon, Clock, Search, MessageCircle, MoreVertical, UserMinus, Ban } from "lucide-react";
import {
  sendFriendRequestAction,
  respondToFriendRequestAction,
  getChatContactsAction,
  removeFriendAction,
  blockUserAction,
} from "@/app/actions/chat";
import type { ChatContact } from "@/lib/chat";

const DEFAULT_AVATAR = "/avatars/default-avatar.svg";
const POLL_INTERVAL_MS = 10_000;

function isPendingRequest(contact: ChatContact): boolean {
  return contact.friendStatus === "pending_incoming" || contact.friendStatus === "pending_outgoing";
}

function relationLabel(relation: ChatContact["relation"]): string {
  if (relation === "sponsor") return "Your sponsor";
  if (relation === "company") return "Company member";
  return "Your downline";
}

export function FriendsGallery({
  contacts: initialContacts,
  emptyMessage = "No sponsor or downline members yet.",
  autoRefreshMode,
}: {
  contacts: ChatContact[];
  emptyMessage?: string;
  /** "requests" re-polls all contacts every few seconds and re-filters to pending ones, so a newly
   * received friend request shows up here without a manual page reload. */
  autoRefreshMode?: "requests";
}) {
  const [contacts, setContacts] = useState(initialContacts);
  const [search, setSearch] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pendingActionId, startAction] = useTransition();

  useEffect(() => {
    if (autoRefreshMode !== "requests") return;
    let cancelled = false;
    async function load() {
      const result = await getChatContactsAction();
      if (!cancelled && result.ok) setContacts(result.contacts.filter(isPendingRequest));
    }
    const interval = setInterval(load, POLL_INTERVAL_MS);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [autoRefreshMode]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return contacts;
    return contacts.filter((c) => c.name.toLowerCase().includes(q) || c.memberId.toLowerCase().includes(q));
  }, [contacts, search]);

  function handleAddFriend(contact: ChatContact) {
    startAction(async () => {
      const result = await sendFriendRequestAction(contact.userId);
      if (result.ok) {
        setContacts((prev) =>
          prev.map((c) => (c.userId === contact.userId ? { ...c, friendStatus: "pending_outgoing" } : c)),
        );
      } else {
        setError(result.error);
      }
    });
  }

  function handleRespond(contact: ChatContact, accept: boolean) {
    if (!contact.friendRequestId) return;
    const requestId = contact.friendRequestId;
    startAction(async () => {
      const result = await respondToFriendRequestAction(requestId, accept);
      if (result.ok) {
        setContacts((prev) =>
          prev.map((c) =>
            c.userId === contact.userId ? { ...c, friendStatus: accept ? "friends" : "none", friendRequestId: null } : c,
          ),
        );
      } else {
        setError(result.error);
      }
    });
  }

  function handleRemove(contact: ChatContact) {
    if (!confirm(`Remove ${contact.name} as a friend?`)) return;
    startAction(async () => {
      const result = await removeFriendAction(contact.userId);
      if (result.ok) {
        setContacts((prev) =>
          prev.map((c) => (c.userId === contact.userId ? { ...c, friendStatus: "none", friendRequestId: null } : c)),
        );
      } else {
        setError(result.error);
      }
    });
  }

  function handleBlock(contact: ChatContact) {
    if (!confirm(`Block ${contact.name}? This also removes them as a friend.`)) return;
    startAction(async () => {
      const result = await blockUserAction(contact.userId);
      if (result.ok) {
        setContacts((prev) =>
          prev.map((c) =>
            c.userId === contact.userId ? { ...c, friendStatus: "none", friendRequestId: null, isBlockedByMe: true } : c,
          ),
        );
      } else {
        setError(result.error);
      }
    });
  }

  return (
    <div>
      <div className="relative max-w-sm">
        <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-navy-400" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name or Member ID..."
          className="w-full rounded-lg border border-navy-200 py-2 pl-9 pr-3 text-sm shadow-sm transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />
      </div>

      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}

      {filtered.length === 0 ? (
        <p className="mt-6 text-sm text-navy-500">{contacts.length === 0 ? emptyMessage : "No matches."}</p>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {filtered.map((contact) => (
            <FriendCard
              key={contact.userId}
              contact={contact}
              pending={!!pendingActionId}
              onAddFriend={() => handleAddFriend(contact)}
              onRespond={(accept) => handleRespond(contact, accept)}
              onRemove={() => handleRemove(contact)}
              onBlock={() => handleBlock(contact)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function FriendCard({
  contact,
  pending,
  onAddFriend,
  onRespond,
  onRemove,
  onBlock,
}: {
  contact: ChatContact;
  pending: boolean;
  onAddFriend: () => void;
  onRespond: (accept: boolean) => void;
  onRemove: () => void;
  onBlock: () => void;
}) {
  const isFriend = contact.friendStatus === "friends";
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="card-hover relative flex flex-col items-center rounded-2xl border border-navy-100 bg-white p-4 text-center shadow-sm">
      {isFriend && !contact.isBlockedByMe && (
        <div className="absolute right-2 top-2">
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label="More options"
            className="flex h-6 w-6 items-center justify-center rounded-full text-navy-400 hover:bg-navy-50"
          >
            <MoreVertical size={14} />
          </button>
          {menuOpen && (
            <div className="absolute right-0 top-7 z-10 w-40 rounded-lg border border-navy-100 bg-white p-1 shadow-lg">
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onRemove();
                }}
                disabled={pending}
                className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs text-navy-700 hover:bg-navy-50 disabled:opacity-50"
              >
                <UserMinus size={13} />
                Remove friend
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onBlock();
                }}
                disabled={pending}
                className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs text-red-600 hover:bg-red-50 disabled:opacity-50"
              >
                <Ban size={13} />
                Block
              </button>
            </div>
          )}
        </div>
      )}
      <div className="relative">
        <div
          className={`h-16 w-16 overflow-hidden rounded-full bg-navy-50 ring-2 ${
            contact.isOnline ? "ring-green-500" : "ring-gray-300"
          }`}
        >
          {contact.photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={contact.photoUrl} alt="" className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-navy-300">
              <User size={28} />
            </div>
          )}
        </div>
        {contact.isOnline && (
          <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white bg-green-500" />
        )}
      </div>
      <p className="mt-2 w-full truncate text-sm font-semibold text-navy-900">{contact.name}</p>
      <p className="font-mono text-xs text-navy-400">{contact.memberId}</p>
      <p className="mt-0.5 text-[11px] text-navy-500">{relationLabel(contact.relation)}</p>

      <div className="mt-3 w-full">
        {isFriend ? (
          <Link
            href={`/dashboard/chat?with=${contact.userId}`}
            className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-navy-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-navy-800"
          >
            <MessageCircle size={13} />
            Chat
          </Link>
        ) : contact.friendStatus === "pending_outgoing" ? (
          <span className="flex w-full items-center justify-center gap-1 rounded-lg bg-amber-100 px-3 py-1.5 text-xs font-medium text-amber-700">
            <Clock size={12} />
            Requested
          </span>
        ) : contact.friendStatus === "pending_incoming" ? (
          <div className="flex w-full gap-1.5">
            <button
              onClick={() => onRespond(true)}
              disabled={pending}
              className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-green-600 px-2 py-1.5 text-xs font-medium text-white hover:bg-green-700 disabled:opacity-50"
            >
              <Check size={12} />
              Accept
            </button>
            <button
              onClick={() => onRespond(false)}
              disabled={pending}
              aria-label="Decline"
              className="flex items-center justify-center rounded-lg bg-navy-100 px-2 py-1.5 text-navy-500 hover:bg-navy-200 disabled:opacity-50"
            >
              <XIcon size={12} />
            </button>
          </div>
        ) : (
          <button
            onClick={onAddFriend}
            disabled={pending}
            className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-navy-200 px-3 py-1.5 text-xs font-medium text-navy-700 hover:bg-navy-50 disabled:opacity-50"
          >
            <UserPlus size={13} />
            Add Friend
          </button>
        )}
      </div>
    </div>
  );
}
