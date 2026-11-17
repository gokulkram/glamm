"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2, UserPlus, X } from "lucide-react";
import {
  createFriendListAction,
  deleteFriendListAction,
  addToFriendListAction,
  removeFromFriendListAction,
} from "@/app/actions/chat";

export function CreateFriendListForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    startTransition(async () => {
      const result = await createFriendListAction(name);
      if (result.ok) {
        setName("");
        router.refresh();
      } else {
        setError(result.error);
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex items-start gap-2">
      <div className="flex-1">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="New list name, e.g. Close Friends"
          className="w-full rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />
        {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
      </div>
      <button
        type="submit"
        disabled={pending || !name.trim()}
        className="rounded-lg bg-navy-900 px-4 py-2 text-sm font-medium text-white hover:bg-navy-800 disabled:opacity-50"
      >
        {pending ? "Creating..." : "Create list"}
      </button>
    </form>
  );
}

export function DeleteFriendListButton({ listId }: { listId: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function handleClick() {
    if (!confirm("Delete this list? This won't remove anyone from your friends.")) return;
    startTransition(async () => {
      const result = await deleteFriendListAction(listId);
      if (result.ok) router.refresh();
    });
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={pending}
      aria-label="Delete list"
      className="rounded-lg p-1.5 text-navy-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
    >
      <Trash2 size={15} />
    </button>
  );
}

export function AddToListForm({
  listId,
  candidates,
}: {
  listId: string;
  candidates: { userId: string; name: string; memberId: string }[];
}) {
  const router = useRouter();
  const [selected, setSelected] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!selected) return;
    setError(null);
    startTransition(async () => {
      const result = await addToFriendListAction(listId, selected);
      if (result.ok) {
        setSelected("");
        router.refresh();
      } else {
        setError(result.error);
      }
    });
  }

  if (candidates.length === 0) {
    return <p className="text-sm text-navy-500">All your friends are already in this list.</p>;
  }

  return (
    <form onSubmit={handleSubmit} className="flex items-start gap-2">
      <select
        value={selected}
        onChange={(e) => setSelected(e.target.value)}
        className="flex-1 rounded-lg border border-navy-200 bg-white px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
      >
        <option value="">Add a friend to this list...</option>
        {candidates.map((c) => (
          <option key={c.userId} value={c.userId}>
            {c.name} ({c.memberId})
          </option>
        ))}
      </select>
      <button
        type="submit"
        disabled={pending || !selected}
        className="flex items-center gap-1.5 rounded-lg bg-navy-900 px-4 py-2 text-sm font-medium text-white hover:bg-navy-800 disabled:opacity-50"
      >
        <UserPlus size={15} />
        Add
      </button>
      {error && <p className="text-xs text-red-600">{error}</p>}
    </form>
  );
}

export function RemoveFromListButton({ listId, friendUserId }: { listId: string; friendUserId: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function handleClick() {
    startTransition(async () => {
      const result = await removeFromFriendListAction(listId, friendUserId);
      if (result.ok) router.refresh();
    });
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={pending}
      aria-label="Remove from list"
      className="rounded-full p-1 text-navy-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
    >
      <X size={14} />
    </button>
  );
}
