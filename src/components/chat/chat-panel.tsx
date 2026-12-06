"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { Send, User, UserPlus, Check, X as XIcon, Clock, Search, Image as ImageIcon, Mic, Square } from "lucide-react";
import {
  sendChatMessage,
  sendChatImage,
  sendChatVoice,
  sendFriendRequestAction,
  respondToFriendRequestAction,
} from "@/app/actions/chat";
import type { ChatContact } from "@/lib/chat";

const DEFAULT_AVATAR = "/avatars/default-avatar.svg";
const POLL_INTERVAL_MS = 4000;
const MAX_RECORDING_SEC = 180;

type ChatMessage = {
  id: string;
  senderId: string;
  type: "TEXT" | "IMAGE" | "VOICE";
  body: string | null;
  attachmentUrl: string | null;
  durationSec: number | null;
  createdAt: string;
};

function relationLabel(relation: ChatContact["relation"]): string {
  if (relation === "sponsor") return "Your sponsor";
  if (relation === "company") return "Company member";
  return "Your downline";
}

function shortRelationLabel(relation: ChatContact["relation"]): string {
  if (relation === "sponsor") return "Sponsor";
  if (relation === "company") return "Company";
  return "Team";
}

export function ChatPanel({
  contacts: initialContacts,
  initialWith,
  currentUserId,
}: {
  contacts: ChatContact[];
  initialWith?: string;
  currentUserId: string;
}) {
  const [contacts, setContacts] = useState(initialContacts);
  const [selectedId, setSelectedId] = useState<string | null>(
    initialWith && initialContacts.some((c) => c.userId === initialWith && c.friendStatus === "friends")
      ? initialWith
      : null,
  );
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [isSending, startSend] = useTransition();
  const [pendingActionId, startAction] = useTransition();
  const [isUploadingMedia, setIsUploadingMedia] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const scrollRef = useRef<HTMLDivElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordingTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const recordingSecondsRef = useRef(0);

  const selected = contacts.find((c) => c.userId === selectedId) ?? null;
  const incomingRequests = contacts.filter((c) => c.friendStatus === "pending_incoming");
  const filteredContacts = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return contacts;
    return contacts.filter((c) => c.name.toLowerCase().includes(q) || c.memberId.toLowerCase().includes(q));
  }, [contacts, search]);

  useEffect(() => {
    if (!selectedId) return;

    let cancelled = false;
    async function load() {
      const res = await fetch(`/api/chat/messages?with=${selectedId}`);
      const data = await res.json();
      if (cancelled) return;
      if (!res.ok) {
        setLoadError(data.error ?? "Could not load conversation.");
        setMessages([]);
        return;
      }
      setLoadError(null);
      setMessages(data.messages);
    }

    load();
    const interval = setInterval(load, POLL_INTERVAL_MS);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [selectedId]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [messages]);

  function handleSend() {
    if (!selectedId || !draft.trim()) return;
    const body = draft.trim();
    setDraft("");
    startSend(async () => {
      const result = await sendChatMessage(selectedId, body);
      if (!result.ok) {
        setLoadError(result.error);
        return;
      }
      await refreshMessages(selectedId);
    });
  }

  async function refreshMessages(withUserId: string) {
    const res = await fetch(`/api/chat/messages?with=${withUserId}`);
    const data = await res.json();
    if (res.ok) setMessages(data.messages);
  }

  function handleImageButtonClick() {
    imageInputRef.current?.click();
  }

  async function handleImageChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !selectedId) return;

    setLoadError(null);
    setIsUploadingMedia(true);
    const formData = new FormData();
    formData.set("image", file);
    const result = await sendChatImage(selectedId, formData);
    setIsUploadingMedia(false);
    if (!result.ok) {
      setLoadError(result.error);
      return;
    }
    await refreshMessages(selectedId);
  }

  async function startRecording() {
    if (!selectedId) return;
    setLoadError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) audioChunksRef.current.push(event.data);
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((track) => track.stop());
        const blob = new Blob(audioChunksRef.current, { type: recorder.mimeType || "audio/webm" });
        const duration = recordingSecondsRef.current;

        setIsUploadingMedia(true);
        const formData = new FormData();
        formData.set("voice", new File([blob], "voice.webm", { type: blob.type }));
        formData.set("durationSec", String(duration));
        const result = await sendChatVoice(selectedId, formData);
        setIsUploadingMedia(false);
        if (!result.ok) {
          setLoadError(result.error);
        } else {
          await refreshMessages(selectedId);
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      recordingSecondsRef.current = 0;
      setRecordingSeconds(0);
      setIsRecording(true);
      recordingTimerRef.current = setInterval(() => {
        recordingSecondsRef.current += 1;
        setRecordingSeconds(recordingSecondsRef.current);
        if (recordingSecondsRef.current >= MAX_RECORDING_SEC) stopRecording();
      }, 1000);
    } catch {
      setLoadError("Could not access your microphone. Check browser permissions.");
    }
  }

  function stopRecording() {
    if (recordingTimerRef.current) {
      clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
    setIsRecording(false);
    mediaRecorderRef.current?.stop();
  }

  useEffect(() => {
    return () => {
      if (recordingTimerRef.current) clearInterval(recordingTimerRef.current);
      mediaRecorderRef.current?.stream?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  function handleAddFriend(contact: ChatContact) {
    startAction(async () => {
      const result = await sendFriendRequestAction(contact.userId);
      if (result.ok) {
        setContacts((prev) =>
          prev.map((c) => (c.userId === contact.userId ? { ...c, friendStatus: "pending_outgoing" } : c)),
        );
      } else {
        setLoadError(result.error);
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
        setLoadError(result.error);
      }
    });
  }

  return (
    <div className="flex flex-col-reverse sm:flex-row">
      <div className="flex min-h-[28rem] flex-1 flex-col border-t border-navy-100 sm:border-t-0 sm:border-r">
        {!selected ? (
          <div className="flex flex-1 items-center justify-center p-8 text-center text-sm text-navy-500">
            Select a friend on the right to start chatting. Not friends yet? Send a request first.
          </div>
        ) : (
          <>
            <div className="flex items-center gap-3 border-b border-navy-100 p-4">
              <ContactAvatar contact={selected} size={36} />
              <div>
                <p className="text-sm font-semibold text-navy-900">{selected.name}</p>
                <p className="text-xs text-navy-500">
                  {selected.memberId} · {relationLabel(selected.relation)}
                  {selected.isOnline && <span className="ml-1 text-green-600">· Online</span>}
                </p>
              </div>
            </div>

            <div ref={scrollRef} className="flex-1 space-y-2 overflow-y-auto p-4">
              {messages.length === 0 ? (
                <p className="text-center text-sm text-navy-400">No messages yet. Say hello!</p>
              ) : (
                messages.map((m) => (
                  <MessageBubble key={m.id} message={m} isOwn={m.senderId === currentUserId} />
                ))
              )}
            </div>

            {loadError && <p className="px-4 text-sm text-red-600">{loadError}</p>}
            {isUploadingMedia && <p className="px-4 text-xs text-navy-400">Sending...</p>}

            <input
              ref={imageInputRef}
              type="file"
              accept="image/*"
              onChange={handleImageChange}
              className="sr-only"
            />

            {isRecording ? (
              <div className="flex items-center gap-2 border-t border-navy-100 p-3">
                <div className="flex flex-1 items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-red-600" />
                  Recording... {formatDuration(recordingSeconds)}
                </div>
                <button
                  onClick={stopRecording}
                  aria-label="Stop and send recording"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-red-600 text-white hover:bg-red-700"
                >
                  <Square size={16} />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2 border-t border-navy-100 p-3">
                <button
                  onClick={handleImageButtonClick}
                  disabled={isUploadingMedia}
                  aria-label="Send image"
                  title="Send image"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-navy-500 hover:bg-navy-50 hover:text-navy-900 disabled:opacity-50"
                >
                  <ImageIcon size={18} />
                </button>
                <button
                  onClick={startRecording}
                  disabled={isUploadingMedia}
                  aria-label="Record voice message"
                  title="Record voice message"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-navy-500 hover:bg-navy-50 hover:text-navy-900 disabled:opacity-50"
                >
                  <Mic size={18} />
                </button>
                <input
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleSend();
                    }
                  }}
                  placeholder="Type a message..."
                  className="flex-1 rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
                <button
                  onClick={handleSend}
                  disabled={isSending || !draft.trim()}
                  aria-label="Send message"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-navy-900 text-white disabled:opacity-50"
                >
                  <Send size={16} />
                </button>
              </div>
            )}
          </>
        )}
      </div>

      <div className="w-full shrink-0 border-b border-navy-100 p-4 sm:w-72 sm:border-b-0">
        {incomingRequests.length > 0 && (
          <div className="mb-4">
            <p className="text-xs font-medium uppercase tracking-wide text-navy-500">
              Friend requests ({incomingRequests.length})
            </p>
            <div className="mt-2 space-y-2">
              {incomingRequests.map((contact) => (
                <div key={contact.userId} className="flex items-center gap-2 rounded-lg border border-indigo-100 bg-indigo-50/50 p-2">
                  <ContactAvatar contact={contact} size={28} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-medium text-navy-900">{contact.name}</p>
                    <p className="truncate text-[10px] text-navy-400">{contact.memberId}</p>
                  </div>
                  <button
                    onClick={() => handleRespond(contact, true)}
                    disabled={pendingActionId}
                    aria-label="Accept"
                    className="flex h-6 w-6 items-center justify-center rounded-full bg-green-600 text-white hover:bg-green-700 disabled:opacity-50"
                  >
                    <Check size={13} />
                  </button>
                  <button
                    onClick={() => handleRespond(contact, false)}
                    disabled={pendingActionId}
                    aria-label="Decline"
                    className="flex h-6 w-6 items-center justify-center rounded-full bg-navy-100 text-navy-500 hover:bg-navy-200 disabled:opacity-50"
                  >
                    <XIcon size={13} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        <p className="text-xs font-medium uppercase tracking-wide text-navy-500">
          Your contacts — everyone under your legs, plus anyone company-wide who allows it
        </p>
        {contacts.length === 0 ? (
          <p className="mt-2 text-sm text-navy-500">No sponsor or downline members yet.</p>
        ) : (
          <>
            <div className="relative mt-2">
              <Search size={13} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-navy-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search contacts..."
                className="w-full rounded-lg border border-navy-200 py-1.5 pl-7 pr-2 text-xs shadow-sm transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
            <div className="mt-3 grid max-h-[32rem] grid-cols-3 gap-2 overflow-y-auto sm:grid-cols-2">
              {filteredContacts.map((contact) => (
                <ContactCard
                  key={contact.userId}
                  contact={contact}
                  selected={selectedId === contact.userId}
                  pending={!!pendingActionId}
                  onSelect={() => setSelectedId(contact.userId)}
                  onAddFriend={() => handleAddFriend(contact)}
                  onRespond={(accept) => handleRespond(contact, accept)}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function ContactCard({
  contact,
  selected,
  pending,
  onSelect,
  onAddFriend,
  onRespond,
}: {
  contact: ChatContact;
  selected: boolean;
  pending: boolean;
  onSelect: () => void;
  onAddFriend: () => void;
  onRespond: (accept: boolean) => void;
}) {
  const isFriend = contact.friendStatus === "friends";

  return (
    <div
      className={`flex flex-col items-center rounded-lg border p-1.5 text-center transition-colors ${
        selected ? "border-navy-900 bg-navy-50" : "border-navy-100"
      }`}
    >
      <button
        type="button"
        onClick={isFriend ? onSelect : undefined}
        disabled={!isFriend}
        className={`relative ${isFriend ? "cursor-pointer" : "cursor-default"}`}
      >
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
      </button>
      <p className="mt-1 w-full truncate text-[11px] font-medium text-navy-800">{contact.name}</p>
      <p className="text-[10px] text-navy-400">{shortRelationLabel(contact.relation)}</p>

      {contact.friendStatus === "friends" && (
        <span className="mt-1 rounded-full bg-green-100 px-1.5 py-0.5 text-[9px] font-medium text-green-700">
          Friends
        </span>
      )}
      {contact.friendStatus === "none" && (
        <button
          onClick={onAddFriend}
          disabled={pending}
          className="mt-1 flex items-center gap-0.5 rounded-full bg-navy-900 px-1.5 py-0.5 text-[9px] font-medium text-white hover:bg-navy-800 disabled:opacity-50"
        >
          <UserPlus size={9} />
          Add
        </button>
      )}
      {contact.friendStatus === "pending_outgoing" && (
        <span className="mt-1 flex items-center gap-0.5 rounded-full bg-amber-100 px-1.5 py-0.5 text-[9px] font-medium text-amber-700">
          <Clock size={9} />
          Requested
        </span>
      )}
      {contact.friendStatus === "pending_incoming" && (
        <div className="mt-1 flex gap-1">
          <button
            onClick={() => onRespond(true)}
            disabled={pending}
            aria-label="Accept"
            className="flex h-5 w-5 items-center justify-center rounded-full bg-green-600 text-white hover:bg-green-700 disabled:opacity-50"
          >
            <Check size={10} />
          </button>
          <button
            onClick={() => onRespond(false)}
            disabled={pending}
            aria-label="Decline"
            className="flex h-5 w-5 items-center justify-center rounded-full bg-navy-100 text-navy-500 hover:bg-navy-200 disabled:opacity-50"
          >
            <XIcon size={10} />
          </button>
        </div>
      )}
    </div>
  );
}

function ContactAvatar({ contact, size }: { contact: ChatContact; size: number }) {
  if (!contact.photoUrl) {
    return (
      <div className="relative" style={{ width: size, height: size }}>
        <div
          className={`flex h-full w-full items-center justify-center rounded-full bg-navy-100 text-navy-400 ring-2 ${
            contact.isOnline ? "ring-green-500" : "ring-gray-300"
          }`}
        >
          <User size={size * 0.55} />
        </div>
        {contact.isOnline && (
          <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-white bg-green-500" />
        )}
      </div>
    );
  }
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={contact.photoUrl}
        alt=""
        style={{ width: size, height: size }}
        className={`rounded-full object-cover ring-2 ${contact.isOnline ? "ring-green-500" : "ring-gray-300"}`}
      />
      {contact.isOnline && (
        <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-white bg-green-500" />
      )}
    </div>
  );
}

function formatDuration(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

function MessageBubble({ message, isOwn }: { message: ChatMessage; isOwn: boolean }) {
  if (message.type === "IMAGE" && message.attachmentUrl) {
    return (
      <div className={`flex ${isOwn ? "justify-end" : "justify-start"}`}>
        <a href={message.attachmentUrl} target="_blank" rel="noreferrer" className="block max-w-[75%]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={message.attachmentUrl}
            alt=""
            className="max-h-64 rounded-2xl border border-navy-100 object-cover shadow-sm"
          />
        </a>
      </div>
    );
  }

  if (message.type === "VOICE" && message.attachmentUrl) {
    return (
      <div className={`flex ${isOwn ? "justify-end" : "justify-start"}`}>
        <div
          className={`max-w-[75%] rounded-2xl px-3 py-2 shadow-sm ${
            isOwn ? "bg-gradient-to-br from-navy-900 to-indigo-800" : "bg-navy-50"
          }`}
        >
          {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
          <audio controls src={message.attachmentUrl} className="h-9 max-w-[220px]" />
          {message.durationSec !== null && (
            <p className={`mt-1 text-[11px] ${isOwn ? "text-white/70" : "text-navy-500"}`}>
              {formatDuration(message.durationSec)}
            </p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={`flex ${isOwn ? "justify-end" : "justify-start"}`}>
      <div
        className={`max-w-[75%] rounded-2xl px-3.5 py-2 text-sm shadow-sm ${
          isOwn
            ? "bg-gradient-to-br from-navy-900 to-indigo-800 text-white"
            : "bg-navy-50 text-navy-900"
        }`}
      >
        {message.body}
      </div>
    </div>
  );
}
