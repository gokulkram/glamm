const ALLOWED_EXTENSIONS = new Set([
  "pdf", "epub", "mobi", "azw3",
  "zip",
  "doc", "docx", "ppt", "pptx", "xls", "xlsx", "txt", "csv", "rtf", "odt",
  "mp4", "mov", "mp3", "wav",
  "png", "jpg", "jpeg", "gif", "webp", "svg",
]);

const MAX_FILE_SIZE_BYTES = 200 * 1024 * 1024; // 200 MB

export function validateUploadedFile(file: File): string | null {
  if (file.size === 0) return "The selected file is empty.";
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return `File is too large (max ${MAX_FILE_SIZE_BYTES / (1024 * 1024)}MB).`;
  }

  const ext = file.name.split(".").pop()?.toLowerCase();
  if (!ext || !ALLOWED_EXTENSIONS.has(ext)) {
    return `File type "${ext ?? "unknown"}" is not allowed. Allowed types: ${Array.from(ALLOWED_EXTENSIONS).join(", ")}.`;
  }

  return null;
}

const ALLOWED_PHOTO_EXTENSIONS = new Set(["jpg", "jpeg", "png", "webp"]);
const MAX_PHOTO_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export function validateProfilePhoto(file: File): string | null {
  if (file.size === 0) return "Select a profile photo.";
  if (file.size > MAX_PHOTO_SIZE_BYTES) {
    return `Photo is too large (max ${MAX_PHOTO_SIZE_BYTES / (1024 * 1024)}MB).`;
  }

  const ext = file.name.split(".").pop()?.toLowerCase();
  if (!ext || !ALLOWED_PHOTO_EXTENSIONS.has(ext)) {
    return "Photo must be a JPG, PNG, or WEBP image.";
  }

  return null;
}

const MAX_REGISTRATION_PHOTO_SIZE_BYTES = 500 * 1024; // 500 KB — client-side compresses to fit before upload.

export function validateRegistrationPhoto(file: File): string | null {
  if (file.size === 0) return "Select a photo.";
  if (file.size > MAX_REGISTRATION_PHOTO_SIZE_BYTES) {
    return `Photo is too large (max ${MAX_REGISTRATION_PHOTO_SIZE_BYTES / 1024}kb).`;
  }

  const ext = file.name.split(".").pop()?.toLowerCase();
  if (!ext || !ALLOWED_PHOTO_EXTENSIONS.has(ext)) {
    return "Photo must be a JPG, PNG, or WEBP image.";
  }

  return null;
}

const MAX_CHAT_IMAGE_SIZE_BYTES = 8 * 1024 * 1024; // 8 MB
const MAX_CHAT_VOICE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
const MAX_CHAT_VOICE_DURATION_SEC = 180; // 3 minutes

/** Chat images are checked by MIME type, not extension — a recorded/pasted blob may not have a real filename. */
export function validateChatImage(file: File): string | null {
  if (file.size === 0) return "Select an image.";
  if (file.size > MAX_CHAT_IMAGE_SIZE_BYTES) {
    return `Image is too large (max ${MAX_CHAT_IMAGE_SIZE_BYTES / (1024 * 1024)}MB).`;
  }
  if (!file.type.startsWith("image/")) {
    return "That file isn't an image.";
  }
  return null;
}

export function validateChatVoice(file: File, durationSec: number): string | null {
  if (file.size === 0) return "No recording captured.";
  if (file.size > MAX_CHAT_VOICE_SIZE_BYTES) {
    return `Voice message is too large (max ${MAX_CHAT_VOICE_SIZE_BYTES / (1024 * 1024)}MB).`;
  }
  if (!file.type.startsWith("audio/")) {
    return "That file isn't an audio recording.";
  }
  if (durationSec > MAX_CHAT_VOICE_DURATION_SEC) {
    return `Voice message is too long (max ${MAX_CHAT_VOICE_DURATION_SEC / 60} minutes).`;
  }
  return null;
}
