import {
  selectLocalWindows, validatedLetter, validatedLocalCards, validatedMoods,
  type LocalProgress, type LocalWorkerReply, type LocalWorkerRequest, type MonthSummary,
} from "./local-analysis";
import { monthSeries } from "./analyze";
import { inPeriod, toPeriod } from "./period";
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
    const timer = setTimeout(() => fail(new Error("Local analysis timed out")), 15 * 60_000);
    signal.addEventListener("abort", abort, { once: true });
    worker.onerror = (event) => { event.preventDefault(); fail(new Error("Local AI unavailable")); };
    worker.onmessage = ({ data }: MessageEvent<LocalWorkerReply>) => {
      if (data.type === "progress") onProgress(data.value);
      else if (data.type === "error") fail(new Error("Local AI unavailable"));
      else { cleanup(); resolve(data); }
    };
    worker.postMessage(request);
  });
}

const guard = async (signal: AbortSignal) => {
  if (signal.aborted) throw new DOMException("Cancelled", "AbortError");
  if (!await localGPUAvailable()) throw new Error("Local AI unavailable");
  if (signal.aborted) throw new DOMException("Cancelled", "AbortError");
};

export async function runLocalAnalysis(
  messages: ParsedMessage[], period: PeriodInput, signal: AbortSignal,
  onProgress: (value: LocalProgress) => void,
) {
  await guard(signal);
  const windows = selectLocalWindows(messages, period);
  if (!windows.length) throw new Error("No readable conversations");
  const p = toPeriod(period);
  const months: MonthSummary[] = monthSeries(
    messages.filter((m) => inPeriod(m.date, p) && !m.isMedia && m.text.trim()), p.from, p.to,
  ).map(({ key, label, count }) => ({ key, label, count }));
  const reply = await runWorker({ task: "analyze", windows, months: months.length >= 3 ? months : undefined }, signal, onProgress);
  return {
    cards: validatedLocalCards(reply.outputs, windows, messages, period),
    moods: validatedMoods(reply.mood, months),
    sampled: windows.reduce((sum, window) => sum + window.messages.length, 0),
  };
}

/** Drafts the closing note from already-approved, name-hidden card text only. */
export async function runLocalLetter(
  facts: string[], hint: string, signal: AbortSignal, onProgress: (value: LocalProgress) => void,
) {
  await guard(signal);
  const reply = await runWorker({ task: "letter", facts: facts.slice(0, 30).map((f) => f.slice(0, 300)), hint }, signal, onProgress);
  return validatedLetter(reply.outputs[0]);
}
