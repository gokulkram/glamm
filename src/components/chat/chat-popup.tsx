"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { X, Send, UserPlus } from "lucide-react";
import { sendChatMessage, sendFriendRequestAction } from "@/app/actions/chat";

const DEFAULT_AVATAR = "/avatars/default-avatar.svg";
const POLL_INTERVAL_MS = 4000;

type ChatMessage = { id: string; senderId: string; body: string; createdAt: string };

export function ChatPopup({
  userId,
  name,
  memberId,
  photoUrl,
  currentUserId,
  onClose,
}: {
  userId: string;
  name: string;
  memberId: string;
  photoUrl: string | null;
  currentUserId: string;
  onClose: () => void;
}) {
  const [messages, setMessages] = useState<ChatMessage[] | null>(null);
  const [needsFriendRequest, setNeedsFriendRequest] = useState(false);
  const [requestSent, setRequestSent] = useState(false);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSending, startSend] = useTransition();
  const [isRequesting, startRequest] = useTransition();
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const res = await fetch(`/api/chat/messages?with=${userId}`);
      const data = await res.json();
      if (cancelled) return;
      if (!res.ok) {
        setNeedsFriendRequest(true);
        setMessages(null);
        return;
      }
      setNeedsFriendRequest(false);
      setMessages(data.messages);
    }
    load();
    const interval = setInterval(load, POLL_INTERVAL_MS);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [userId]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [messages]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  function handleSendRequest() {
    startRequest(async () => {
      setError(null);
      const result = await sendFriendRequestAction(userId);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setRequestSent(true);
    });
  }

  function handleSend() {
    if (!draft.trim()) return;
    startSend(async () => {
      setError(null);
      const result = await sendChatMessage(userId, draft);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setDraft("");
      const res = await fetch(`/api/chat/messages?with=${userId}`);
      const data = await res.json();
      if (res.ok) setMessages(data.messages);
    });
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-navy-900/40 p-4"
      onClick={onClose}
      role="presentation"
    >
      <div
        className="flex max-h-[80vh] w-full max-w-sm flex-col overflow-hidden rounded-2xl bg-white shadow-premium"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-label={`Chat with ${name}`}
      >
        <div className="flex items-center gap-3 bg-gradient-to-r from-navy-900 to-indigo-800 px-4 py-3 text-white">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={photoUrl ?? DEFAULT_AVATAR}
            alt=""
            className="h-10 w-10 shrink-0 rounded-full border-2 border-white/40 object-cover"
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{name}</p>
            <p className="font-mono text-[11px] text-white/70">{memberId}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close chat"
            className="rounded-full p-1 text-white/80 hover:bg-white/10 hover:text-white"
          >
            <X size={18} />
          </button>
        </div>

        <div ref={scrollRef} className="flex-1 space-y-2 overflow-y-auto bg-slate-50 p-3" style={{ minHeight: 220 }}>
          {needsFriendRequest ? (
            <div className="flex h-full flex-col items-center justify-center gap-3 px-2 text-center text-sm text-navy-600">
              {requestSent ? (
                <p>Friend request sent — you&apos;ll be able to chat once they accept.</p>
              ) : (
                <>
                  <p>Send a friend request to start chatting with {name}.</p>
                  <button
                    type="button"
                    onClick={handleSendRequest}
                    disabled={isRequesting}
                    className="flex items-center gap-1.5 rounded-lg bg-navy-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-navy-800 disabled:opacity-60"
                  >
                    <UserPlus size={14} />
                    {isRequesting ? "Sending..." : "Send friend request"}
                  </button>
                </>
              )}
            </div>
          ) : messages === null ? (
            <p className="mt-6 text-center text-xs text-navy-400">Loading...</p>
          ) : messages.length === 0 ? (
            <p className="mt-6 text-center text-xs text-navy-400">No messages yet. Say hello!</p>
          ) : (
            messages.map((m) => (
              <div key={m.id} className={`flex ${m.senderId === currentUserId ? "justify-end" : "justify-start"}`}>
                <div
                  className={`max-w-[75%] rounded-2xl px-3 py-1.5 text-sm ${
                    m.senderId === currentUserId
                      ? "bg-navy-900 text-white"
                      : "border border-navy-100 bg-white text-navy-800"
                  }`}
                >
                  {m.body}
                </div>
              </div>
            ))
          )}
        </div>

        {error && <p className="px-3 pt-2 text-xs text-red-600">{error}</p>}

        {!needsFriendRequest && (
          <div className="flex items-center gap-2 border-t border-navy-100 p-2">
            <input
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  handleSend();
                }
              }}
              placeholder="Type a message..."
              className="flex-1 rounded-full border border-navy-200 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
            <button
              type="button"
              onClick={handleSend}
              disabled={isSending || !draft.trim()}
              aria-label="Send message"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-navy-900 text-white hover:bg-navy-800 disabled:opacity-60"
            >
              <Send size={14} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
