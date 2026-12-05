import { unzip, strFromU8 } from "fflate";

export const MAX_EXPORT_BYTES = 100 * 1024 * 1024;
export const MAX_CHAT_BYTES = 20 * 1024 * 1024;
export type ImportedChat = { name: string; text: string };
type ExportFile = Pick<File, "name" | "size" | "arrayBuffer" | "text">;

function isChatFile(name: string) {
  const parts = name.replaceAll("\\", "/").split("/");
  return /\.txt$/i.test(name) && !parts.some((part) => part.startsWith(".") || part === "__MACOSX");
}

/** Only text entries are inflated; archives and chat contents never leave the browser. */
export async function importChat(file: ExportFile): Promise<ImportedChat[]> {
  if (!/\.(txt|zip)$/i.test(file.name)) {
    throw new Error("Choose a WhatsApp export ending in .txt or .zip.");
  }
  if (file.size > MAX_EXPORT_BYTES) {
    throw new Error("This export is over 100 MB. Export without media, or choose the .txt file inside.");
  }
  if (/\.txt$/i.test(file.name)) {
    if (file.size > MAX_CHAT_BYTES) throw new Error("This chat is over 20 MB. Choose a smaller export.");
    const text = await file.text();
    if (!text.trim()) throw new Error("This file is empty. Choose another export.");
    return [{ name: file.name, text }];
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  return new Promise((resolve, reject) => {
    let textBytes = 0;
    let entries = 0;
    let chats = 0;
    let limitError: Error | null = null;
    unzip(bytes, {
      filter(entry) {
        entries += 1;
        if (entries > 10000) {
          limitError = new Error("This archive has too many files. Choose the .txt chat file instead.");
        }
        if (limitError || !isChatFile(entry.name)) return false;
        chats += 1;
        textBytes += entry.originalSize;
        if (chats > 50 || textBytes > MAX_CHAT_BYTES) {
          limitError = new Error("This archive contains too much text. Choose one .txt chat file instead.");
          return false;
        }
        return true;
      },
    }, (error, files) => {
      if (limitError) return reject(limitError);
      if (error) return reject(new Error("We couldn't open this ZIP. It may be damaged or password-protected. Choose the .txt file instead."));
      const result = Object.entries(files).map(([name, data]) => ({ name, text: strFromU8(data) }));
      if (!result.length) return reject(new Error("No .txt chat found in this ZIP. Choose a WhatsApp chat export."));
      if (result.reduce((total, chat) => total + chat.text.length, 0) > MAX_CHAT_BYTES) {
        return reject(new Error("This archive contains too much text. Choose one .txt chat file instead."));
      }
      const nonempty = result.filter((chat) => chat.text.trim());
      if (!nonempty.length) return reject(new Error("The chat files in this ZIP are empty. Choose another export."));
      nonempty.sort((a, b) => Number(/(?:^|\/)\_chat\.txt$/i.test(b.name)) - Number(/(?:^|\/)\_chat\.txt$/i.test(a.name)) || a.name.localeCompare(b.name));
      resolve(nonempty);
    });
  });
}