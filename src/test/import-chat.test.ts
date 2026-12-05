// @vitest-environment node
import { describe, expect, it } from "vitest";
import { strToU8, zipSync } from "fflate";
import { importChat, MAX_CHAT_BYTES, MAX_EXPORT_BYTES } from "@/lib/import-chat";

const text = "[13/02/2026, 10:00] Maya: hello 👋\n[13/02/2026, 10:01] Dev: hey";
function file(name: string, data: Uint8Array) {
  return { name, size: data.length, text: async () => new TextDecoder().decode(data), arrayBuffer: async () => Uint8Array.from(data).buffer };
}
const archive = (entries: Record<string, Uint8Array>) => file("WhatsApp.zip", zipSync(entries));

describe("private WhatsApp export import", () => {
  it("accepts a .txt export unchanged", async () => {
    expect(await importChat(file("Chat.TXT", strToU8(text)))).toEqual([{ name: "Chat.TXT", text }]);
  });
  it("extracts _chat.txt from a ZIP and ignores media and hidden metadata", async () => {
    expect(await importChat(archive({
      "Export/_chat.txt": strToU8(text),
      "Export/photo.jpg": new Uint8Array([1, 2, 3]),
      "__MACOSX/._chat.txt": strToU8("metadata"),
      ".hidden.txt": strToU8("hidden"),
    }))).toEqual([{ name: "Export/_chat.txt", text }]);
  });
  it("accepts Android export filenames and preserves Unicode", async () => {
    const chats = await importChat(archive({ "WhatsApp Chat with Dev.txt": strToU8(text) }));
    expect(chats[0]?.text).toBe(text);
  });
  it("returns separate choices rather than combining multiple conversations", async () => {
    const chats = await importChat(archive({ "second.txt": strToU8("another chat"), "_chat.txt": strToU8(text) }));
    expect(chats).toEqual([{ name: "_chat.txt", text }, { name: "second.txt", text: "another chat" }]);
  });
  it("rejects a ZIP without text", async () => {
    await expect(importChat(archive({ "photo.jpg": new Uint8Array([1]) }))).rejects.toThrow("No .txt chat");
  });
  it("rejects corrupt archives", async () => {
    await expect(importChat(file("broken.zip", strToU8("not a zip")))).rejects.toThrow("couldn't open this ZIP");
  });
  it("rejects empty text and empty archived conversations", async () => {
    await expect(importChat(file("empty.txt", strToU8(" \n")))).rejects.toThrow("empty");
    await expect(importChat(archive({ "_chat.txt": strToU8(" \n") }))).rejects.toThrow("empty");
  });
  it("rejects unsupported extensions", async () => {
    await expect(importChat(file("photo.jpg", strToU8(text)))).rejects.toThrow(".txt or .zip");
  });
  it("bounds source file sizes before reading them", async () => {
    await expect(importChat({ ...file("large.zip", new Uint8Array()), size: MAX_EXPORT_BYTES + 1 })).rejects.toThrow("100 MB");
    await expect(importChat({ ...file("large.txt", new Uint8Array()), size: MAX_CHAT_BYTES + 1 })).rejects.toThrow("20 MB");
  });
  it("rejects excessive text entries", async () => {
    await expect(importChat(archive(Object.fromEntries(Array.from({ length: 51 }, (_, i) => [`chat-${i}.txt`, strToU8(text)]))))).rejects.toThrow("too much text");
  });
});