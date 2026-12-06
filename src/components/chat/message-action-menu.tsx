"use client";

import { useState } from "react";
import { Smile, Reply, Forward, Pencil, Trash2, Star, Pin, Copy } from "lucide-react";
import { EmojiPicker } from "@/components/chat/emoji-picker";
import {
  reactToMessageAction,
  toggleStarAction,
  togglePinAction,
  deleteMessageAction,
  forwardMessageAction,
} from "@/app/actions/chat";

type Props = {
  messageId: string;
  isOwn: boolean;
  isTextMessage: boolean;
  isDeleted: boolean;
  starredByMe: boolean;
  isPinned: boolean;
  plainTextBody: string | null;
  forwardTargets: { userId: string; name: string }[];
  onReply: () => void;
  onEdit: () => void;
  onChanged: () => void;
};

export function MessageActionMenu({
  messageId,
  isOwn,
  isTextMessage,
  isDeleted,
  starredByMe,
  isPinned,
  plainTextBody,
  forwardTargets,
  onReply,
  onEdit,
  onChanged,
}: Props) {
  const [showEmoji, setShowEmoji] = useState(false);
  const [showForward, setShowForward] = useState(false);

  if (isDeleted) return null;

  async function handleReact(emoji: string) {
    setShowEmoji(false);
    await reactToMessageAction(messageId, emoji);
    onChanged();
  }

  async function handleStar() {
    await toggleStarAction(messageId);
    onChanged();
  }

  async function handlePin() {
    await togglePinAction(messageId);
    onChanged();
  }

  async function handleDelete() {
    if (!confirm("Delete this message for everyone?")) return;
    await deleteMessageAction(messageId);
    onChanged();
  }

  async function handleForward(toUserId: string) {
    setShowForward(false);
    await forwardMessageAction(toUserId, messageId);
  }

  function handleCopy() {
    if (plainTextBody) navigator.clipboard?.writeText(plainTextBody).catch(() => {});
  }

  return (
    <div className="relative flex items-center gap-0.5 rounded-full border border-navy-100 bg-white px-1 py-0.5 shadow-sm">
      <button
        type="button"
        onClick={() => setShowEmoji((v) => !v)}
        aria-label="React"
        title="React"
        className="flex h-6 w-6 items-center justify-center rounded-full text-navy-500 hover:bg-navy-50"
      >
        <Smile size={13} />
      </button>
      {showEmoji && <EmojiPicker onPick={handleReact} onClose={() => setShowEmoji(false)} />}

      <button
        type="button"
        onClick={onReply}
        aria-label="Reply"
        title="Reply"
        className="flex h-6 w-6 items-center justify-center rounded-full text-navy-500 hover:bg-navy-50"
      >
        <Reply size={13} />
      </button>

      <button
        type="button"
        onClick={() => setShowForward((v) => !v)}
        aria-label="Forward"
        title="Forward"
        className="flex h-6 w-6 items-center justify-center rounded-full text-navy-500 hover:bg-navy-50"
      >
        <Forward size={13} />
      </button>
      {showForward && (
        <div className="absolute bottom-full z-20 mb-2 w-44 rounded-lg border border-navy-100 bg-white p-1 shadow-lg">
          {forwardTargets.length === 0 ? (
            <p className="p-2 text-xs text-navy-400">No friends to forward to.</p>
          ) : (
            forwardTargets.map((t) => (
              <button
                key={t.userId}
                type="button"
                onClick={() => handleForward(t.userId)}
                className="block w-full truncate rounded-md px-2 py-1.5 text-left text-xs text-navy-700 hover:bg-navy-50"
              >
                {t.name}
              </button>
            ))
          )}
        </div>
      )}

      {isTextMessage && (
        <button
          type="button"
          onClick={handleCopy}
          aria-label="Copy"
          title="Copy"
          className="flex h-6 w-6 items-center justify-center rounded-full text-navy-500 hover:bg-navy-50"
        >
          <Copy size={13} />
        </button>
      )}

      <button
        type="button"
        onClick={handleStar}
        aria-label={starredByMe ? "Unstar" : "Star"}
        title={starredByMe ? "Unstar" : "Star"}
        className={`flex h-6 w-6 items-center justify-center rounded-full hover:bg-navy-50 ${starredByMe ? "text-amber-500" : "text-navy-500"}`}
      >
        <Star size={13} fill={starredByMe ? "currentColor" : "none"} />
      </button>

      <button
        type="button"
        onClick={handlePin}
        aria-label={isPinned ? "Unpin" : "Pin"}
        title={isPinned ? "Unpin" : "Pin"}
        className={`flex h-6 w-6 items-center justify-center rounded-full hover:bg-navy-50 ${isPinned ? "text-indigo-600" : "text-navy-500"}`}
      >
        <Pin size={13} fill={isPinned ? "currentColor" : "none"} />
      </button>

      {isOwn && isTextMessage && (
        <button
          type="button"
          onClick={onEdit}
          aria-label="Edit"
          title="Edit"
          className="flex h-6 w-6 items-center justify-center rounded-full text-navy-500 hover:bg-navy-50"
        >
          <Pencil size={13} />
        </button>
      )}

      {isOwn && (
        <button
          type="button"
          onClick={handleDelete}
          aria-label="Delete"
          title="Delete"
          className="flex h-6 w-6 items-center justify-center rounded-full text-red-500 hover:bg-red-50"
        >
          <Trash2 size={13} />
        </button>
      )}
    </div>
  );
}
