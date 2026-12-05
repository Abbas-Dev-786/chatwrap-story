import { selectLocalWindows, validatedLocalCards, type LocalProgress, type LocalWorkerReply } from "./local-analysis";
import type { ParsedMessage } from "./parse-whatsapp";
import type { PeriodInput } from "./period";

export async function localGPUAvailable(): Promise<boolean> {
  try {
    if (!globalThis.isSecureContext || !("gpu" in navigator)) return false;
    const gpu = navigator.gpu as { requestAdapter: () => Promise<{ features: { has: (name: string) => boolean } } | null> };
    const adapter = await gpu.requestAdapter();
    return adapter?.features.has("shader-f16") ?? false;
  } catch { return false; }
}

export async function runLocalAnalysis(
  messages: ParsedMessage[], year: PeriodInput, signal: AbortSignal,
  onProgress: (value: LocalProgress) => void,
) {
  if (signal.aborted) throw new DOMException("Cancelled", "AbortError");
  if (!await localGPUAvailable()) throw new Error("Local AI unavailable");
  if (signal.aborted) throw new DOMException("Cancelled", "AbortError");
  const windows = selectLocalWindows(messages, year);
  if (!windows.length) throw new Error("No readable conversations");
  const worker = new Worker(new URL("./local-analysis-worker.ts", import.meta.url), { type: "module" });
  return new Promise<{ cards: ReturnType<typeof validatedLocalCards>; sampled: number }>((resolve, reject) => {
    const cleanup = () => {
      clearTimeout(timer);
      signal.removeEventListener("abort", abort);
      worker.terminate();
    };
    const fail = (error: Error) => { cleanup(); reject(error); };
    const abort = () => fail(new DOMException("Cancelled", "AbortError"));
    // A stalled download or GPU must not trap the creator indefinitely.
    const timer = setTimeout(() => fail(new Error("Local analysis timed out")), 15 * 60_000);
    signal.addEventListener("abort", abort, { once: true });
    worker.onerror = (event) => { event.preventDefault(); fail(new Error("Local AI unavailable")); };
    worker.onmessage = ({ data }: MessageEvent<LocalWorkerReply>) => {
      if (data.type === "progress") onProgress(data.value);
      else if (data.type === "error") fail(new Error("Local AI unavailable"));
      else if (data.type === "result") {
        try {
          const cards = validatedLocalCards(data.outputs, windows, messages, year);
          cleanup();
          resolve({ cards, sampled: windows.reduce((sum, window) => sum + window.messages.length, 0) });
        } catch { fail(new Error("Invalid local result")); }
      }
    };
    worker.postMessage({ windows });
  });
}