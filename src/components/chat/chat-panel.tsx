"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import {
  Send, User, UserPlus, Check, CheckCheck, X as XIcon, Clock, Search, Image as ImageIcon, Mic, Square,
  MoreVertical, UserMinus, Ban, Info, ArrowLeft, Archive, ArchiveRestore, Star, Pin, Smile,
} from "lucide-react";
import {
  sendChatMessage,
  sendChatImage,
  sendChatVoice,
  sendFriendRequestAction,
  respondToFriendRequestAction,
  removeFriendAction,
  blockUserAction,
  unblockUserAction,
  editMessageAction,
  archiveConversationAction,
  unarchiveConversationAction,
  getConversationListAction,
  setTypingAction,
  getStarredMessagesAction,
  reactToMessageAction,
  searchMessagesAction,
} from "@/app/actions/chat";
import { EmojiPicker } from "@/components/chat/emoji-picker";
import { MessageActionMenu } from "@/components/chat/message-action-menu";
import type { ChatContact, ConversationSummary } from "@/lib/chat";

const DEFAULT_AVATAR = "/avatars/default-avatar.svg";
const POLL_INTERVAL_MS = 4000;
const MAX_RECORDING_SEC = 180;
const TYPING_THROTTLE_MS = 2000;

type ChatMessage = {
  id: string;
  senderId: string;
  type: "TEXT" | "IMAGE" | "VOICE";
  body: string | null;
  attachmentUrl: string | null;
  durationSec: number | null;
  createdAt: string;
  editedAt: string | null;
  isDeleted: boolean;
  isForwarded: boolean;
  pinnedAt: string | null;
  starredByMe: boolean;
  reactions: { emoji: string; userId: string }[];
  replyTo: { id: string; senderId: string; type: "TEXT" | "IMAGE" | "VOICE"; preview: string } | null;
  read: boolean | null;
};

type ListFilter = "all" | "archived" | "starred";

type StarredEntry = {
  id: string;
  senderId: string;
  receiverId: string;
  type: "TEXT" | "IMAGE" | "VOICE";
  body: string | null;
  attachmentUrl: string | null;
  createdAt: Date;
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
  const [otherTyping, setOtherTyping] = useState(false);
  const [draft, setDraft] = useState("");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [isSending, startSend] = useTransition();
  const [pendingActionId, startAction] = useTransition();
  const [isUploadingMedia, setIsUploadingMedia] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [replyingTo, setReplyingTo] = useState<ChatMessage | null>(null);
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showChatInfo, setShowChatInfo] = useState(false);
  const [listFilter, setListFilter] = useState<ListFilter>("all");
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [starredMessages, setStarredMessages] = useState<StarredEntry[]>([]);
  const [contactMenuOpenId, setContactMenuOpenId] = useState<string | null>(null);
  const [showMessageSearch, setShowMessageSearch] = useState(false);
  const [messageSearchQuery, setMessageSearchQuery] = useState("");
  const [messageSearchResults, setMessageSearchResults] = useState<
    { id: string; senderId: string; body: string | null; createdAt: Date }[]
  >([]);
  const [highlightedMessageId, setHighlightedMessageId] = useState<string | null>(null);

  const scrollRef = useRef<HTMLDivElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordingTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const recordingSecondsRef = useRef(0);
  const lastTypingPingRef = useRef(0);

  const selected = contacts.find((c) => c.userId === selectedId) ?? null;
  const incomingRequests = contacts.filter((c) => c.friendStatus === "pending_incoming");
  const friends = contacts.filter((c) => c.friendStatus === "friends");
  const conversationByUserId = useMemo(() => {
    const map = new Map<string, ConversationSummary>();
    for (const c of conversations) map.set(c.userId, c);
    return map;
  }, [conversations]);

  const filteredContacts = useMemo(() => {
    const q = search.trim().toLowerCase();
    let base = contacts.filter((c) => {
      if (listFilter === "archived") {
        return c.friendStatus === "friends" && conversationByUserId.get(c.userId)?.isArchived;
      }
      return true;
    });
    if (q) {
      base = base.filter((c) => c.name.toLowerCase().includes(q) || c.memberId.toLowerCase().includes(q));
    }
    // Recent conversations first: friends with message history sorted by most
    // recent activity, then friends with no history yet, then non-friends.
    return [...base].sort((a, b) => {
      const aTime = conversationByUserId.get(a.userId)?.lastMessage?.createdAt;
      const bTime = conversationByUserId.get(b.userId)?.lastMessage?.createdAt;
      if (aTime && bTime) return new Date(bTime).getTime() - new Date(aTime).getTime();
      if (aTime) return -1;
      if (bTime) return 1;
      return 0;
    });
  }, [contacts, search, listFilter, conversationByUserId]);

  const forwardTargets = useMemo(
    () => friends.filter((f) => f.userId !== selectedId).map((f) => ({ userId: f.userId, name: f.name })),
    [friends, selectedId],
  );

  const pinnedMessage = useMemo(() => [...messages].reverse().find((m) => m.pinnedAt && !m.isDeleted) ?? null, [messages]);

  useEffect(() => {
    async function loadConversations() {
      const result = await getConversationListAction();
      if (result.ok) setConversations(result.conversations);
    }
    loadConversations();
    const interval = setInterval(loadConversations, POLL_INTERVAL_MS * 2);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (listFilter !== "starred") return;
    let cancelled = false;
    getStarredMessagesAction().then((result) => {
      if (!cancelled && result.ok) setStarredMessages(result.messages);
    });
    return () => {
      cancelled = true;
    };
  }, [listFilter]);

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
      setOtherTyping(!!data.isTyping);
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

  useEffect(() => {
    setShowChatInfo(false);
    setShowMessageSearch(false);
    setMessageSearchQuery("");
    setMessageSearchResults([]);
    setReplyingTo(null);
    setEditingMessageId(null);
    setDraft("");
  }, [selectedId]);

  useEffect(() => {
    if (!selectedId || !showMessageSearch || !messageSearchQuery.trim()) {
      setMessageSearchResults([]);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(async () => {
      const result = await searchMessagesAction(selectedId, messageSearchQuery);
      if (!cancelled && result.ok) setMessageSearchResults(result.results);
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [selectedId, showMessageSearch, messageSearchQuery]);

  function handleJumpToMessage(messageId: string) {
    setShowMessageSearch(false);
    setHighlightedMessageId(messageId);
    requestAnimationFrame(() => {
      document.getElementById(`msg-${messageId}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
    });
    setTimeout(() => setHighlightedMessageId(null), 2000);
  }

  async function refreshMessages(withUserId: string) {
    const res = await fetch(`/api/chat/messages?with=${withUserId}`);
    const data = await res.json();
    if (res.ok) {
      setMessages(data.messages);
      setOtherTyping(!!data.isTyping);
    }
  }

  function handleDraftChange(value: string) {
    setDraft(value);
    if (!selectedId) return;
    const now = Date.now();
    if (now - lastTypingPingRef.current > TYPING_THROTTLE_MS) {
      lastTypingPingRef.current = now;
      void setTypingAction(selectedId);
    }
  }

  function handleSend() {
    if (!selectedId || !draft.trim()) return;
    const body = draft.trim();
    const replyToId = replyingTo?.id ?? null;
    const editId = editingMessageId;
    setDraft("");
    setReplyingTo(null);
    setEditingMessageId(null);
    startSend(async () => {
      const result = editId
        ? await editMessageAction(editId, body)
        : await sendChatMessage(selectedId, body, replyToId);
      if (!result.ok) {
        setLoadError(result.error);
        return;
      }
      await refreshMessages(selectedId);
    });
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

  function handleRemoveFriend(contact: ChatContact) {
    if (!confirm(`Remove ${contact.name} as a friend?`)) return;
    setContactMenuOpenId(null);
    startAction(async () => {
      const result = await removeFriendAction(contact.userId);
      if (result.ok) {
        setContacts((prev) =>
          prev.map((c) => (c.userId === contact.userId ? { ...c, friendStatus: "none", friendRequestId: null } : c)),
        );
        if (selectedId === contact.userId) setSelectedId(null);
      } else {
        setLoadError(result.error);
      }
    });
  }

  function handleBlock(contact: ChatContact) {
    if (!confirm(`Block ${contact.name}? This also removes them as a friend.`)) return;
    setContactMenuOpenId(null);
    startAction(async () => {
      const result = await blockUserAction(contact.userId);
      if (result.ok) {
        setContacts((prev) =>
          prev.map((c) =>
            c.userId === contact.userId ? { ...c, friendStatus: "none", friendRequestId: null, isBlockedByMe: true } : c,
          ),
        );
        if (selectedId === contact.userId) setSelectedId(null);
      } else {
        setLoadError(result.error);
      }
    });
  }

  function handleUnblock(contact: ChatContact) {
    setContactMenuOpenId(null);
    startAction(async () => {
      const result = await unblockUserAction(contact.userId);
      if (result.ok) {
        setContacts((prev) => prev.map((c) => (c.userId === contact.userId ? { ...c, isBlockedByMe: false } : c)));
      } else {
        setLoadError(result.error);
      }
    });
  }

  function handleToggleArchive(contact: ChatContact) {
    const isArchived = conversationByUserId.get(contact.userId)?.isArchived;
    startAction(async () => {
      const result = isArchived
        ? await unarchiveConversationAction(contact.userId)
        : await archiveConversationAction(contact.userId);
      if (result.ok) {
        const refreshed = await getConversationListAction();
        if (refreshed.ok) setConversations(refreshed.conversations);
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
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-navy-900">{selected.name}</p>
                <p className="truncate text-xs text-navy-500">
                  {otherTyping ? (
                    <span className="text-indigo-600">typing...</span>
                  ) : (
                    <>
                      {selected.memberId} · {relationLabel(selected.relation)}
                      {selected.isOnline && <span className="ml-1 text-green-600">· Online</span>}
                    </>
                  )}
                </p>
              </div>
              <button
                onClick={() => {
                  setShowMessageSearch((v) => !v);
                  setShowChatInfo(false);
                }}
                aria-label="Search chat history"
                title="Search chat history"
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${showMessageSearch ? "bg-navy-100 text-navy-900" : "text-navy-400 hover:bg-navy-50"}`}
              >
                <Search size={16} />
              </button>
              <button
                onClick={() => {
                  setShowChatInfo((v) => !v);
                  setShowMessageSearch(false);
                }}
                aria-label="Chat info"
                title="Chat info"
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${showChatInfo ? "bg-navy-100 text-navy-900" : "text-navy-400 hover:bg-navy-50"}`}
              >
                <Info size={16} />
              </button>
            </div>

            {showMessageSearch && (
              <div className="border-b border-navy-100 p-3">
                <div className="relative">
                  <Search size={13} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-navy-400" />
                  <input
                    autoFocus
                    value={messageSearchQuery}
                    onChange={(e) => setMessageSearchQuery(e.target.value)}
                    placeholder="Search chat history..."
                    className="w-full rounded-lg border border-navy-200 py-1.5 pl-7 pr-2 text-xs shadow-sm transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
                {messageSearchQuery.trim() && (
                  <div className="mt-2 max-h-48 space-y-1 overflow-y-auto">
                    {messageSearchResults.length === 0 ? (
                      <p className="px-1 text-xs text-navy-400">No matches.</p>
                    ) : (
                      messageSearchResults.map((r) => (
                        <button
                          key={r.id}
                          onClick={() => handleJumpToMessage(r.id)}
                          className="block w-full truncate rounded-md px-2 py-1.5 text-left text-xs text-navy-700 hover:bg-navy-50"
                        >
                          {r.body}
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>
            )}

            {pinnedMessage && (
              <div className="flex items-center gap-2 border-b border-indigo-100 bg-indigo-50/60 px-4 py-1.5 text-xs text-indigo-800">
                <Pin size={12} />
                <span className="truncate">
                  {pinnedMessage.body ?? (pinnedMessage.type === "IMAGE" ? "Photo" : "Voice message")}
                </span>
              </div>
            )}

            <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto p-4">
              {messages.length === 0 ? (
                <p className="text-center text-sm text-navy-400">No messages yet. Say hello!</p>
              ) : (
                messages.map((m) => (
                  <div
                    key={m.id}
                    id={`msg-${m.id}`}
                    className={`rounded-xl transition-colors ${highlightedMessageId === m.id ? "bg-amber-100/70" : ""}`}
                  >
                    <MessageBubble
                      message={m}
                      isOwn={m.senderId === currentUserId}
                      forwardTargets={forwardTargets}
                      onReply={() => setReplyingTo(m)}
                      onEdit={() => {
                        setEditingMessageId(m.id);
                        setDraft(m.body ?? "");
                      }}
                      onChanged={() => refreshMessages(selected.userId)}
                    />
                  </div>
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

            {(replyingTo || editingMessageId) && (
              <div className="flex items-center gap-2 border-t border-navy-100 bg-navy-50/60 px-4 py-2 text-xs text-navy-600">
                <span className="flex-1 truncate">
                  {editingMessageId ? "Editing message" : `Replying to: ${replyingTo?.body ?? (replyingTo?.type === "IMAGE" ? "Photo" : "Voice message")}`}
                </span>
                <button
                  onClick={() => {
                    setReplyingTo(null);
                    setEditingMessageId(null);
                    setDraft("");
                  }}
                  className="text-navy-400 hover:text-navy-700"
                >
                  <XIcon size={14} />
                </button>
              </div>
            )}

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
              <div className="relative flex items-center gap-2 border-t border-navy-100 p-3">
                <button
                  onClick={() => setShowEmojiPicker((v) => !v)}
                  aria-label="Emoji"
                  title="Emoji"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-navy-500 hover:bg-navy-50 hover:text-navy-900"
                >
                  <Smile size={18} />
                </button>
                {showEmojiPicker && (
                  <div className="absolute bottom-full left-3">
                    <EmojiPicker
                      onPick={(emoji) => {
                        setDraft((d) => d + emoji);
                        setShowEmojiPicker(false);
                      }}
                      onClose={() => setShowEmojiPicker(false)}
                    />
                  </div>
                )}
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
                  onChange={(e) => handleDraftChange(e.target.value)}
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

      <div className="w-full shrink-0 border-b border-navy-100 p-4 sm:w-80 sm:border-b-0">
        {showChatInfo && selected ? (
          <ChatInfoPanel
            contact={selected}
            isArchived={!!conversationByUserId.get(selected.userId)?.isArchived}
            onBack={() => setShowChatInfo(false)}
            onRemove={() => handleRemoveFriend(selected)}
            onBlock={() => handleBlock(selected)}
            onUnblock={() => handleUnblock(selected)}
            onToggleArchive={() => handleToggleArchive(selected)}
            sharedImages={messages.filter((m) => m.type === "IMAGE" && !m.isDeleted && m.attachmentUrl).map((m) => m.attachmentUrl as string)}
          />
        ) : (
          <>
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

            <div className="flex items-center justify-between">
              <p className="text-xs font-medium uppercase tracking-wide text-navy-500">
                Your contacts
              </p>
              <div className="flex gap-1">
                <button
                  onClick={() => setListFilter("all")}
                  className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${listFilter === "all" ? "bg-navy-900 text-white" : "text-navy-500 hover:bg-navy-50"}`}
                >
                  All
                </button>
                <button
                  onClick={() => setListFilter("archived")}
                  className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${listFilter === "archived" ? "bg-navy-900 text-white" : "text-navy-500 hover:bg-navy-50"}`}
                >
                  Archived
                </button>
                <button
                  onClick={() => setListFilter("starred")}
                  className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${listFilter === "starred" ? "bg-navy-900 text-white" : "text-navy-500 hover:bg-navy-50"}`}
                >
                  Starred
                </button>
              </div>
            </div>

            {listFilter === "starred" ? (
              starredMessages.length === 0 ? (
                <p className="mt-3 text-xs text-navy-400">No starred messages yet.</p>
              ) : (
                <div className="mt-3 max-h-[32rem] space-y-1.5 overflow-y-auto">
                  {starredMessages.map((m) => {
                    const otherId = m.senderId === currentUserId ? m.receiverId : m.senderId;
                    const contact = contacts.find((c) => c.userId === otherId);
                    return (
                      <button
                        key={m.id}
                        onClick={() => {
                          setListFilter("all");
                          setSelectedId(otherId);
                        }}
                        className="flex w-full flex-col items-start rounded-lg border border-navy-100 p-2 text-left hover:bg-navy-50"
                      >
                        <span className="text-[11px] font-medium text-navy-800">{contact?.name ?? "Unknown"}</span>
                        <span className="truncate text-[11px] text-navy-500">
                          {m.body ?? (m.type === "IMAGE" ? "Photo" : "Voice message")}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )
            ) : contacts.length === 0 ? (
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
                {filteredContacts.length === 0 ? (
                  <p className="mt-3 text-xs text-navy-400">
                    {listFilter === "archived" ? "No archived conversations." : "No matches."}
                  </p>
                ) : (
                  <div className="-mr-2 mt-3 grid max-h-[32rem] grid-cols-3 content-start gap-2 overflow-y-auto overscroll-contain pb-1 pr-2 pt-1 [scrollbar-color:theme(colors.navy.300)_transparent] [scrollbar-width:thin]">
                    {filteredContacts.map((contact) => (
                      <ContactCard
                        key={contact.userId}
                        contact={contact}
                        selected={selectedId === contact.userId}
                        pending={!!pendingActionId}
                        unreadCount={conversationByUserId.get(contact.userId)?.unreadCount ?? 0}
                        previewText={formatLastMessagePreview(conversationByUserId.get(contact.userId)?.lastMessage ?? null)}
                        menuOpen={contactMenuOpenId === contact.userId}
                        onToggleMenu={() => setContactMenuOpenId((id) => (id === contact.userId ? null : contact.userId))}
                        onSelect={() => setSelectedId(contact.userId)}
                        onAddFriend={() => handleAddFriend(contact)}
                        onRespond={(accept) => handleRespond(contact, accept)}
                        onRemove={() => handleRemoveFriend(contact)}
                        onBlock={() => handleBlock(contact)}
                      />
                    ))}
                  </div>
                )}
              </>
            )}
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
  unreadCount,
  previewText,
  menuOpen,
  onToggleMenu,
  onSelect,
  onAddFriend,
  onRespond,
  onRemove,
  onBlock,
}: {
  contact: ChatContact;
  selected: boolean;
  pending: boolean;
  unreadCount: number;
  previewText: string | null;
  menuOpen: boolean;
  onToggleMenu: () => void;
  onSelect: () => void;
  onAddFriend: () => void;
  onRespond: (accept: boolean) => void;
  onRemove: () => void;
  onBlock: () => void;
}) {
  const isFriend = contact.friendStatus === "friends";

  return (
    <div
      className={`relative flex flex-col items-center rounded-lg border p-1.5 text-center transition-colors ${
        selected ? "border-navy-900 bg-navy-50" : "border-navy-100"
      }`}
    >
      {isFriend && (
        <button
          type="button"
          onClick={onToggleMenu}
          aria-label="More options"
          className="absolute right-0.5 top-0.5 flex h-4 w-4 items-center justify-center rounded-full text-navy-300 hover:bg-navy-100 hover:text-navy-600"
        >
          <MoreVertical size={11} />
        </button>
      )}
      {menuOpen && (
        <div className="absolute right-0 top-4 z-20 w-32 rounded-lg border border-navy-100 bg-white p-1 text-left shadow-lg">
          <button
            type="button"
            onClick={onRemove}
            className="flex w-full items-center gap-1.5 rounded-md px-2 py-1 text-[11px] text-navy-700 hover:bg-navy-50"
          >
            <UserMinus size={11} />
            Remove
          </button>
          <button
            type="button"
            onClick={onBlock}
            className="flex w-full items-center gap-1.5 rounded-md px-2 py-1 text-[11px] text-red-600 hover:bg-red-50"
          >
            <Ban size={11} />
            Block
          </button>
        </div>
      )}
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
          <img src={contact.photoUrl ?? DEFAULT_AVATAR} alt="" loading="lazy" className="h-full w-full object-cover" />
        </div>
        {contact.isOnline && (
          <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-white bg-green-500" />
        )}
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[9px] font-semibold text-white">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>
      <p className="mt-1 w-full truncate text-[11px] font-medium text-navy-800">{contact.name}</p>
      {previewText ? (
        <p className="w-full truncate text-[10px] text-navy-400">{previewText}</p>
      ) : (
        <p className="text-[10px] text-navy-400">{shortRelationLabel(contact.relation)}</p>
      )}

      {contact.friendStatus === "friends" && (
        <span className="mt-1 rounded-full bg-green-100 px-1.5 py-0.5 text-[9px] font-medium text-green-700">
          Friends
        </span>
      )}
      {contact.friendStatus === "none" && !contact.isBlockedByMe && (
        <button
          onClick={onAddFriend}
          disabled={pending}
          className="mt-1 flex items-center gap-0.5 rounded-full bg-navy-900 px-1.5 py-0.5 text-[9px] font-medium text-white hover:bg-navy-800 disabled:opacity-50"
        >
          <UserPlus size={9} />
          Add
        </button>
      )}
      {contact.isBlockedByMe && (
        <span className="mt-1 rounded-full bg-red-100 px-1.5 py-0.5 text-[9px] font-medium text-red-700">Blocked</span>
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

function ChatInfoPanel({
  contact,
  isArchived,
  onBack,
  onRemove,
  onBlock,
  onUnblock,
  onToggleArchive,
  sharedImages,
}: {
  contact: ChatContact;
  isArchived: boolean;
  onBack: () => void;
  onRemove: () => void;
  onBlock: () => void;
  onUnblock: () => void;
  onToggleArchive: () => void;
  sharedImages: string[];
}) {
  return (
    <div>
      <button onClick={onBack} className="flex items-center gap-1 text-xs text-navy-500 hover:text-navy-900">
        <ArrowLeft size={13} />
        Back to contacts
      </button>

      <div className="mt-3 overflow-hidden rounded-xl border border-navy-100">
        <div className="h-16 w-full bg-navy-100">
          {contact.coverPhotoUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={contact.coverPhotoUrl} alt="" className="h-full w-full object-cover" />
          )}
        </div>
        <div className="flex flex-col items-center p-3 pt-0">
          <div className="-mt-6 h-14 w-14 overflow-hidden rounded-full border-2 border-white bg-navy-50">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={contact.photoUrl ?? DEFAULT_AVATAR} alt="" className="h-full w-full object-cover" />
          </div>
          <p className="mt-1 text-sm font-semibold text-navy-900">{contact.name}</p>
          <p className="font-mono text-xs text-navy-400">{contact.memberId}</p>
          {contact.statusText && <p className="mt-1 text-xs text-indigo-600">{contact.statusText}</p>}
          {contact.bio && <p className="mt-1 text-center text-xs text-navy-600">{contact.bio}</p>}
        </div>
      </div>

      {sharedImages.length > 0 && (
        <div className="mt-3">
          <p className="text-xs font-medium uppercase tracking-wide text-navy-500">Shared media</p>
          <div className="mt-1.5 grid grid-cols-3 gap-1">
            {sharedImages.slice(0, 9).map((url, i) => (
              <a key={`${url}-${i}`} href={url} target="_blank" rel="noreferrer" className="block aspect-square overflow-hidden rounded-md bg-navy-50">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={url} alt="" className="h-full w-full object-cover" />
              </a>
            ))}
          </div>
        </div>
      )}

      <div className="mt-4 space-y-1.5">
        <button
          onClick={onToggleArchive}
          className="flex w-full items-center gap-2 rounded-lg border border-navy-200 px-3 py-2 text-xs font-medium text-navy-700 hover:bg-navy-50"
        >
          {isArchived ? <ArchiveRestore size={13} /> : <Archive size={13} />}
          {isArchived ? "Unarchive conversation" : "Archive conversation"}
        </button>
        <button
          onClick={onRemove}
          className="flex w-full items-center gap-2 rounded-lg border border-navy-200 px-3 py-2 text-xs font-medium text-navy-700 hover:bg-navy-50"
        >
          <UserMinus size={13} />
          Remove friend
        </button>
        {contact.isBlockedByMe ? (
          <button
            onClick={onUnblock}
            className="flex w-full items-center gap-2 rounded-lg border border-navy-200 px-3 py-2 text-xs font-medium text-navy-700 hover:bg-navy-50"
          >
            <Ban size={13} />
            Unblock
          </button>
        ) : (
          <button
            onClick={onBlock}
            className="flex w-full items-center gap-2 rounded-lg border border-red-200 px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50"
          >
            <Ban size={13} />
            Block
          </button>
        )}
      </div>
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

function formatLastMessagePreview(lastMessage: ConversationSummary["lastMessage"]): string | null {
  if (!lastMessage) return null;
  const prefix = lastMessage.isOwn ? "You: " : "";
  if (lastMessage.isDeleted) return `${prefix}Message deleted`;
  if (lastMessage.type === "IMAGE") return `${prefix}Photo`;
  if (lastMessage.type === "VOICE") return `${prefix}Voice message`;
  return `${prefix}${lastMessage.body ?? ""}`;
}

function ReactionChips({ reactions, onToggle }: { reactions: { emoji: string; userId: string }[]; onToggle: (emoji: string) => void }) {
  if (reactions.length === 0) return null;
  const grouped = new Map<string, number>();
  for (const r of reactions) grouped.set(r.emoji, (grouped.get(r.emoji) ?? 0) + 1);

  return (
    <div className="mt-1 flex flex-wrap gap-1">
      {Array.from(grouped.entries()).map(([emoji, count]) => (
        <button
          key={emoji}
          type="button"
          onClick={() => onToggle(emoji)}
          className="flex items-center gap-0.5 rounded-full border border-navy-100 bg-white px-1.5 py-0.5 text-[11px] shadow-sm hover:bg-navy-50"
        >
          <span>{emoji}</span>
          <span className="text-navy-500">{count}</span>
        </button>
      ))}
    </div>
  );
}

function MessageBubble({
  message,
  isOwn,
  forwardTargets,
  onReply,
  onEdit,
  onChanged,
}: {
  message: ChatMessage;
  isOwn: boolean;
  forwardTargets: { userId: string; name: string }[];
  onReply: () => void;
  onEdit: () => void;
  onChanged: () => void;
}) {
  const [hovered, setHovered] = useState(false);

  async function handleReactionToggle(emoji: string) {
    await reactToMessageAction(message.id, emoji);
    onChanged();
  }

  if (message.isDeleted) {
    return (
      <div className={`flex ${isOwn ? "justify-end" : "justify-start"}`}>
        <div className="max-w-[75%] rounded-2xl bg-navy-50 px-3.5 py-2 text-xs italic text-navy-400">
          This message was deleted
        </div>
      </div>
    );
  }

  const content = (() => {
    if (message.type === "IMAGE" && message.attachmentUrl) {
      return (
        <a href={message.attachmentUrl} target="_blank" rel="noreferrer" className="block max-w-[75%]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={message.attachmentUrl}
            alt=""
            className="max-h-64 rounded-2xl border border-navy-100 object-cover shadow-sm"
          />
        </a>
      );
    }
    if (message.type === "VOICE" && message.attachmentUrl) {
      return (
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
      );
    }
    return (
      <div
        className={`max-w-[75%] rounded-2xl px-3.5 py-2 text-sm shadow-sm ${
          isOwn ? "bg-gradient-to-br from-navy-900 to-indigo-800 text-white" : "bg-navy-50 text-navy-900"
        }`}
      >
        {message.replyTo && (
          <div className={`mb-1 rounded-lg border-l-2 px-2 py-1 text-[11px] ${isOwn ? "border-white/40 bg-white/10 text-white/80" : "border-navy-300 bg-navy-100/60 text-navy-600"}`}>
            {message.replyTo.preview}
          </div>
        )}
        {message.body}
        {message.editedAt && <span className={`ml-1 text-[10px] ${isOwn ? "text-white/60" : "text-navy-400"}`}>(edited)</span>}
      </div>
    );
  })();

  return (
    <div
      className={`group flex flex-col ${isOwn ? "items-end" : "items-start"}`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {message.isForwarded && (
        <p className="text-[10px] italic text-navy-400">Forwarded</p>
      )}
      <div className={`flex items-end gap-1.5 ${isOwn ? "flex-row-reverse" : ""}`}>
        {content}
        {hovered && (
          <MessageActionMenu
            messageId={message.id}
            isOwn={isOwn}
            isTextMessage={message.type === "TEXT"}
            isDeleted={message.isDeleted}
            starredByMe={message.starredByMe}
            isPinned={!!message.pinnedAt}
            plainTextBody={message.body}
            forwardTargets={forwardTargets}
            onReply={onReply}
            onEdit={onEdit}
            onChanged={onChanged}
          />
        )}
      </div>
      <ReactionChips reactions={message.reactions} onToggle={handleReactionToggle} />
      <div className={`mt-0.5 flex items-center gap-1 text-[10px] text-navy-400 ${isOwn ? "flex-row-reverse" : ""}`}>
        {message.starredByMe && <Star size={10} className="text-amber-500" fill="currentColor" />}
        {isOwn && message.read !== null && (
          message.read ? <CheckCheck size={12} className="text-indigo-500" /> : <Check size={12} />
        )}
      </div>
    </div>
  );
}
