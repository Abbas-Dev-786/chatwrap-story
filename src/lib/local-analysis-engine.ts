import {
  LOCAL_MODEL, LOCAL_MODEL_F32, selectLocalWindows, validatedLetter, validatedLocalCards,
  type LocalProgress, type LocalWorkerReply, type LocalWorkerRequest,
} from "./local-analysis";
import type { ParsedMessage } from "./parse-whatsapp";
import type { PeriodInput } from "./period";

async function localModelForDevice(): Promise<typeof LOCAL_MODEL | typeof LOCAL_MODEL_F32 | null> {
  try {
    if (!globalThis.isSecureContext || !("gpu" in navigator)) return null;
    const gpu = navigator.gpu as { requestAdapter: () => Promise<{ features: { has: (name: string) => boolean } } | null> };
    const adapter = await gpu.requestAdapter();
    return adapter ? (adapter.features.has("shader-f16") ? LOCAL_MODEL : LOCAL_MODEL_F32) : null;
  } catch { return null; }
}

export async function localGPUAvailable(): Promise<boolean> {
  return (await localModelForDevice()) !== null;
}
type ResultReply = Extract<LocalWorkerReply, { type: "result" }>;

/** One dedicated Worker per task; always terminated on success, error, cancel or timeout. */
function runWorker(
  request: LocalWorkerRequest,
  signal: AbortSignal,
  onProgress: (value: LocalProgress) => void,
): Promise<ResultReply> {
  const worker = new Worker(new URL("./local-analysis-worker.ts", import.meta.url), { type: "module" });
  return new Promise<ResultReply>((resolve, reject) => {
    const cleanup = () => {
      clearTimeout(timer);
      signal.removeEventListener("abort", abort);
      worker.terminate();
    };
    const fail = (error: Error) => { cleanup(); reject(error); };
    const abort = () => fail(new DOMException("Cancelled", "AbortError"));
    // A stalled download or GPU must not trap the creator indefinitely.
    let timer = setTimeout(() => fail(new Error("Local analysis timed out")), 15 * 60_000);
    signal.addEventListener("abort", abort, { once: true });
    worker.onerror = (event) => { event.preventDefault(); fail(new Error("Local AI unavailable")); };
    worker.onmessage = ({ data }: MessageEvent<LocalWorkerReply>) => {
      if (data.type === "progress") {
        clearTimeout(timer);
        timer = setTimeout(() => fail(new Error("Local analysis timed out")), 15 * 60_000);
        onProgress(data.value);
      }
      else if (data.type === "error") fail(new Error("Local AI unavailable"));
      else { cleanup(); resolve(data); }
    };
    worker.postMessage(request);
  });
}

const guard = async (signal: AbortSignal) => {
  if (signal.aborted) throw new DOMException("Cancelled", "AbortError");
  const model = await localModelForDevice();
  if (!model) throw new Error("Local AI unavailable");
  if (signal.aborted) throw new DOMException("Cancelled", "AbortError");
  return model;
};

export async function runLocalAnalysis(
  messages: ParsedMessage[], period: PeriodInput, signal: AbortSignal,
  onProgress: (value: LocalProgress) => void,
) {
  const model = await guard(signal);
  const windows = selectLocalWindows(messages, period);
  if (!windows.length) throw new Error("No readable conversations");
  const reply = await runWorker({ task: "analyze", model, windows }, signal, onProgress);
  const allCards = validatedLocalCards(reply.outputs, windows, messages, period);
  const cards = allCards.length <= 12 ? allCards : Array.from({ length: 12 }, (_, i) => allCards[Math.round(i * (allCards.length - 1) / 11)]!);
  return {
    cards,
    moods: new Map<string, string>(),
    sampled: new Set(windows.flatMap((window) => window.messages.map((message) => message.id))).size,
  };
}

/** Drafts the closing note from already-approved, name-hidden card text only. */
export async function runLocalLetter(
  facts: string[], hint: string, signal: AbortSignal, onProgress: (value: LocalProgress) => void,
) {
  const model = await guard(signal);
  const reply = await runWorker({ task: "letter", model, facts: facts.slice(0, 30).map((f) => f.slice(0, 300)), hint }, signal, onProgress);
  return validatedLetter(reply.outputs[0]);
}
