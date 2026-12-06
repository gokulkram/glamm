"use server";

import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import {
  sendMessage,
  sendMediaMessage,
  sendFriendRequest,
  respondToFriendRequest,
  getChatContacts,
  getPendingIncomingCount,
  type ChatContact,
} from "@/lib/chat";
import { validateChatImage, validateChatVoice } from "@/lib/upload-validation";
import { generatePhotoFilename, saveChatAttachment } from "@/lib/public-storage";
import { createFriendList, deleteFriendList, addToFriendList, removeFromFriendList } from "@/lib/friend-lists";

type ActionResult = { ok: true } | { ok: false; error: string };

export async function sendChatMessage(receiverId: string, body: string): Promise<ActionResult> {
  const session = await getServerSession(authOptions);
  if (!session) return { ok: false, error: "You must be logged in." };

  try {
    await sendMessage(session.user.id, receiverId, body);
    return { ok: true };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Could not send message." };
  }
}

export async function sendChatImage(receiverId: string, formData: FormData): Promise<ActionResult> {
  const session = await getServerSession(authOptions);
  if (!session) return { ok: false, error: "You must be logged in." };

  const file = formData.get("image");
  if (!(file instanceof File)) return { ok: false, error: "Select an image." };

  const validationError = validateChatImage(file);
  if (validationError) return { ok: false, error: validationError };

  try {
    const filename = generatePhotoFilename(file.name || "image.jpg");
    const buffer = Buffer.from(await file.arrayBuffer());
    const url = await saveChatAttachment(filename, buffer);
    await sendMediaMessage(session.user.id, receiverId, "IMAGE", url);
    return { ok: true };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Could not send image." };
  }
}

export async function sendChatVoice(receiverId: string, formData: FormData): Promise<ActionResult> {
  const session = await getServerSession(authOptions);
  if (!session) return { ok: false, error: "You must be logged in." };

  const file = formData.get("voice");
  const durationSec = Number(formData.get("durationSec") ?? 0);
  if (!(file instanceof File)) return { ok: false, error: "No recording captured." };

  const validationError = validateChatVoice(file, durationSec);
  if (validationError) return { ok: false, error: validationError };

  try {
    const filename = generatePhotoFilename(file.name || "voice.webm");
    const buffer = Buffer.from(await file.arrayBuffer());
    const url = await saveChatAttachment(filename, buffer);
    await sendMediaMessage(session.user.id, receiverId, "VOICE", url, Math.round(durationSec));
    return { ok: true };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Could not send voice message." };
  }
}

export async function sendFriendRequestAction(receiverId: string): Promise<ActionResult> {
  const session = await getServerSession(authOptions);
  if (!session) return { ok: false, error: "You must be logged in." };

  try {
    await sendFriendRequest(session.user.id, receiverId);
    return { ok: true };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Could not send friend request." };
  }
}

export async function respondToFriendRequestAction(requestId: string, accept: boolean): Promise<ActionResult> {
  const session = await getServerSession(authOptions);
  if (!session) return { ok: false, error: "You must be logged in." };

  try {
    await respondToFriendRequest(session.user.id, requestId, accept);
    return { ok: true };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Could not respond to friend request." };
  }
}

export async function getChatContactsAction(): Promise<
  { ok: true; contacts: ChatContact[] } | { ok: false; error: string }
> {
  const session = await getServerSession(authOptions);
  if (!session) return { ok: false, error: "You must be logged in." };

  const contacts = await getChatContacts(session.user.id);
  return { ok: true, contacts };
}

export async function getPendingIncomingCountAction(): Promise<
  { ok: true; count: number } | { ok: false; error: string }
> {
  const session = await getServerSession(authOptions);
  if (!session) return { ok: false, error: "You must be logged in." };

  const count = await getPendingIncomingCount(session.user.id);
  return { ok: true, count };
}

export async function createFriendListAction(name: string): Promise<ActionResult> {
  const session = await getServerSession(authOptions);
  if (!session) return { ok: false, error: "You must be logged in." };

  try {
    await createFriendList(session.user.id, name);
    return { ok: true };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Could not create list." };
  }
}

export async function deleteFriendListAction(listId: string): Promise<ActionResult> {
  const session = await getServerSession(authOptions);
  if (!session) return { ok: false, error: "You must be logged in." };

  try {
    await deleteFriendList(session.user.id, listId);
    return { ok: true };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Could not delete list." };
  }
}

export async function addToFriendListAction(listId: string, friendUserId: string): Promise<ActionResult> {
  const session = await getServerSession(authOptions);
  if (!session) return { ok: false, error: "You must be logged in." };

  try {
    await addToFriendList(session.user.id, listId, friendUserId);
    return { ok: true };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Could not add to list." };
  }
}

export async function removeFromFriendListAction(listId: string, friendUserId: string): Promise<ActionResult> {
  const session = await getServerSession(authOptions);
  if (!session) return { ok: false, error: "You must be logged in." };

  try {
    await removeFromFriendList(session.user.id, listId, friendUserId);
    return { ok: true };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Could not remove from list." };
  }
}
