import { describe, it, expect } from "vitest";
import { validateUploadedFile, validateChatImage, validateChatVoice } from "@/lib/upload-validation";

describe("validateUploadedFile", () => {
  it("accepts a normal PDF", () => {
    const file = new File(["content"], "ebook.pdf", { type: "application/pdf" });
    expect(validateUploadedFile(file)).toBeNull();
  });

  it("rejects an executable by extension, even with a benign MIME type claimed", () => {
    const file = new File(["MZ..."], "totally-safe.exe", { type: "application/pdf" });
    expect(validateUploadedFile(file)).toMatch(/not allowed/i);
  });

  it("rejects a script file", () => {
    const file = new File(["<?php system($_GET['c']); ?>"], "shell.php");
    expect(validateUploadedFile(file)).toMatch(/not allowed/i);
  });

  it("rejects an empty file", () => {
    const file = new File([], "empty.pdf");
    expect(validateUploadedFile(file)).toMatch(/empty/i);
  });

  it("rejects a file with no extension", () => {
    const file = new File(["content"], "noextension");
    expect(validateUploadedFile(file)).toMatch(/not allowed/i);
  });

  it("rejects a file over the size limit", () => {
    const bigChunk = new Uint8Array(201 * 1024 * 1024);
    const file = new File([bigChunk], "huge.zip");
    expect(validateUploadedFile(file)).toMatch(/too large/i);
  });
});

describe("validateChatImage", () => {
  it("accepts a normal image by MIME type regardless of filename", () => {
    const file = new File(["fake-bytes"], "blob", { type: "image/png" });
    expect(validateChatImage(file)).toBeNull();
  });

  it("rejects a non-image MIME type", () => {
    const file = new File(["not an image"], "notes.txt", { type: "text/plain" });
    expect(validateChatImage(file)).toMatch(/isn't an image/i);
  });

  it("rejects an oversized image", () => {
    const bigChunk = new Uint8Array(9 * 1024 * 1024);
    const file = new File([bigChunk], "big.jpg", { type: "image/jpeg" });
    expect(validateChatImage(file)).toMatch(/too large/i);
  });

  it("rejects an empty file", () => {
    const file = new File([], "empty.jpg", { type: "image/jpeg" });
    expect(validateChatImage(file)).toMatch(/select an image/i);
  });
});

describe("validateChatVoice", () => {
  it("accepts a normal voice recording within the duration limit", () => {
    const file = new File(["fake-audio-bytes"], "voice.webm", { type: "audio/webm" });
    expect(validateChatVoice(file, 30)).toBeNull();
  });

  it("rejects a non-audio MIME type", () => {
    const file = new File(["not audio"], "notes.txt", { type: "text/plain" });
    expect(validateChatVoice(file, 10)).toMatch(/isn't an audio recording/i);
  });

  it("rejects a recording over the duration limit", () => {
    const file = new File(["fake-audio-bytes"], "voice.webm", { type: "audio/webm" });
    expect(validateChatVoice(file, 181)).toMatch(/too long/i);
  });

  it("rejects an oversized recording", () => {
    const bigChunk = new Uint8Array(11 * 1024 * 1024);
    const file = new File([bigChunk], "voice.webm", { type: "audio/webm" });
    expect(validateChatVoice(file, 30)).toMatch(/too large/i);
  });
});
