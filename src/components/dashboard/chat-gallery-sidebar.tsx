"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { MessageCircle, UserPlus, Clock, Mail } from "lucide-react";
import { sendFriendRequestAction } from "@/app/actions/chat";
import type { ChatContact } from "@/lib/chat";

const DEFAULT_AVATAR = "/avatars/default-avatar.svg";

export function ChatGallerySidebar({ contacts: initialContacts }: { contacts: ChatContact[] }) {
  const [contacts, setContacts] = useState(initialContacts);
  const [pendingId, startTransition] = useTransition();
  const pendingRequestCount = contacts.filter((c) => c.friendStatus === "pending_incoming").length;

  function handleAddFriend(contact: ChatContact) {
    startTransition(async () => {
      const result = await sendFriendRequestAction(contact.userId);
      if (result.ok) {
        setContacts((prev) =>
          prev.map((c) => (c.userId === contact.userId ? { ...c, friendStatus: "pending_outgoing" } : c)),
        );
      }
    });
  }

  return (
    <div className="rounded-xl border border-navy-100 bg-white p-4 shadow-sm lg:self-start">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-navy-900">Chat Gallery</h2>
        {pendingRequestCount > 0 && (
          <Link
            href="/dashboard/chat"
            className="rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-medium text-indigo-700"
          >
            {pendingRequestCount} request{pendingRequestCount > 1 ? "s" : ""}
          </Link>
        )}
      </div>
      <p className="mt-1 text-xs text-navy-500">
        Your downline, sponsor, and anyone company-wide who allows chat. Green dot means online. Not
        friends yet? Clicking sends a friend request first — you can only chat once they accept.
      </p>
      {contacts.length === 0 ? (
        <p className="mt-3 text-sm text-navy-500">
          No contacts yet.{" "}
          <Link href="/dashboard/chat" className="underline">
            Open chat
          </Link>
          .
        </p>
      ) : (
        <div className="mt-3 grid grid-cols-3 gap-2">
          {contacts.slice(0, 12).map((contact) => {
            const avatar = (
              <div className="relative">
                <div
                  className={`h-12 w-12 overflow-hidden rounded-full bg-navy-50 ring-2 ${
                    contact.isOnline ? "ring-green-500" : "ring-gray-300"
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={contact.photoUrl ?? DEFAULT_AVATAR} alt="" className="h-full w-full object-cover" />
                </div>
                {contact.isOnline && (
                  <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-white bg-green-500" />
                )}
                {contact.friendStatus === "friends" && (
                  <span className="absolute -bottom-1 -left-1 flex h-5 w-5 items-center justify-center rounded-full border-2 border-white bg-indigo-600 text-white shadow-sm">
                    <MessageCircle size={10} />
                  </span>
                )}
                {contact.friendStatus === "none" && (
                  <span className="absolute -bottom-1 -left-1 flex h-5 w-5 items-center justify-center rounded-full border-2 border-white bg-navy-700 text-white shadow-sm">
                    <UserPlus size={10} />
                  </span>
                )}
                {contact.friendStatus === "pending_outgoing" && (
                  <span className="absolute -bottom-1 -left-1 flex h-5 w-5 items-center justify-center rounded-full border-2 border-white bg-amber-500 text-white shadow-sm">
                    <Clock size={10} />
                  </span>
                )}
                {contact.friendStatus === "pending_incoming" && (
                  <span className="absolute -bottom-1 -left-1 flex h-5 w-5 items-center justify-center rounded-full border-2 border-white bg-green-600 text-white shadow-sm">
                    <Mail size={10} />
                  </span>
                )}
              </div>
            );

            if (contact.friendStatus === "friends") {
              return (
                <Link
                  key={contact.userId}
                  href={`/dashboard/chat?with=${contact.userId}`}
                  className="flex w-full min-w-0 flex-col items-center rounded-lg border border-navy-100 p-1.5 text-center hover:bg-navy-50"
                >
                  {avatar}
                  <p className="mt-1 w-full truncate text-[11px] font-medium text-navy-800">{contact.name}</p>
                </Link>
              );
            }

            if (contact.friendStatus === "pending_incoming") {
              return (
                <Link
                  key={contact.userId}
                  href="/dashboard/chat"
                  title="Respond to their friend request to start chatting"
                  className="flex w-full min-w-0 flex-col items-center rounded-lg border border-navy-100 p-1.5 text-center hover:bg-navy-50"
                >
                  {avatar}
                  <p className="mt-1 w-full truncate text-[11px] font-medium text-navy-800">{contact.name}</p>
                  <p className="w-full truncate text-[9px] text-green-700">Wants to chat</p>
                </Link>
              );
            }

            if (contact.friendStatus === "pending_outgoing") {
              return (
                <div
                  key={contact.userId}
                  title="Friend request sent — waiting for them to accept"
                  className="flex w-full min-w-0 flex-col items-center rounded-lg border border-navy-100 p-1.5 text-center opacity-80"
                >
                  {avatar}
                  <p className="mt-1 w-full truncate text-[11px] font-medium text-navy-800">{contact.name}</p>
                  <p className="w-full truncate text-[9px] text-amber-700">Requested</p>
                </div>
              );
            }

            return (
              <button
                key={contact.userId}
                type="button"
                disabled={pendingId}
                onClick={() => handleAddFriend(contact)}
                title="Send a friend request — once accepted, you can chat"
                className="flex w-full min-w-0 flex-col items-center rounded-lg border border-navy-100 p-1.5 text-center hover:bg-navy-50 disabled:opacity-50"
              >
                {avatar}
                <p className="mt-1 w-full truncate text-[11px] font-medium text-navy-800">{contact.name}</p>
                <p className="w-full truncate text-[9px] text-navy-400">Add friend</p>
              </button>
            );
          })}
        </div>
      )}
      <Link
        href="/dashboard/chat"
        className="mt-4 block rounded-lg bg-gradient-to-r from-navy-900 to-indigo-800 px-3 py-2 text-center text-xs font-medium text-white shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-glow"
      >
        Open chat
      </Link>
    </div>
  );
}
