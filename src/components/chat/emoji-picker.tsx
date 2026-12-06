"use client";

import { useEffect, useRef } from "react";

const COMMON_EMOJIS = [
  "👍", "❤️", "😂", "😮", "😢", "🙏", "🎉", "🔥",
  "😊", "😍", "😁", "👏", "🙌", "💯", "✅", "👌",
  "😎", "🤔", "😅", "🥳", "😭", "😡", "👋", "🤝",
];

export function EmojiPicker({ onPick, onClose }: { onPick: (emoji: string) => void; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (ref.current && !ref.current.contains(event.target as Node)) onClose();
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [onClose]);

  return (
    <div
      ref={ref}
      className="absolute bottom-full left-0 z-20 mb-2 grid max-w-[calc(100vw-2rem)] grid-cols-6 gap-1 rounded-xl border border-navy-100 bg-white p-2 shadow-lg sm:grid-cols-8"
    >
      {COMMON_EMOJIS.map((emoji) => (
        <button
          key={emoji}
          type="button"
          onClick={() => onPick(emoji)}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-lg hover:bg-navy-50"
        >
          {emoji}
        </button>
      ))}
    </div>
  );
}
