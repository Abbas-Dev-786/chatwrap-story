import { afterEach, describe, expect, it, vi } from "vitest";
import { analyze } from "@/lib/analyze";
import { buildPublished, newDraft } from "@/lib/curate";
import { selectLocalWindows, validatedLocalCards, type LocalWindow } from "@/lib/local-analysis";
import { localGPUAvailable, runLocalAnalysis } from "@/lib/local-analysis-engine";
import type { ParsedMessage } from "@/lib/parse-whatsapp";

const messages: ParsedMessage[] = [
  { id: "m1", author: "Maya", date: new Date("2026-02-13T10:00:00"), text: "The train is delayed. Bring the emergency biscuits!", isMedia: false },
  { id: "m2", author: "Dev", date: new Date("2026-02-13T10:01:00"), text: "Emergency biscuits packed, platform 3 here we come.", isMedia: false },
];
const output = (patch: Record<string, unknown> = {}) => JSON.stringify({ insights: [{
  section: "remember", title: "Emergency biscuits", caption: "A delayed train and a snack plan.",
  messageIds: ["m1", "m2"], ...patch,
}] });

afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); vi.useRealTimers(); });

describe("private local understanding", () => {
  it("reconstructs exact original quotes rather than using invented model quotes", () => {
    const windows = selectLocalWindows(messages, 2026);
    const cards = validatedLocalCards([output({ quotes: [{ text: "fabricated" }] })], windows, messages, 2026);
    expect(cards[0]?.quotes.map((quote) => quote.text)).toEqual(messages.map((message) => message.text));
    expect(cards[0]?.quotes.map((quote) => quote.author)).toEqual(["Maya", "Dev"]);
  });
  it("rejects message references the model never saw", () => {
    const windows = selectLocalWindows(messages.slice(0, 1), 2026);
    expect(validatedLocalCards([output()], windows, messages, 2026)).toEqual([]);
  });
  it("rejects malformed output and invented message IDs", () => {
    const windows = selectLocalWindows(messages, 2026);
    expect(validatedLocalCards(["not JSON"], windows, messages, 2026)).toEqual([]);
    expect(validatedLocalCards([output({ messageIds: ["invented"] })], windows, messages, 2026)).toEqual([]);
  });
  it("cannot replace measured counts or generate quiz answers", () => {
    const windows = selectLocalWindows(messages, 2026);
    expect(validatedLocalCards([output({ section: "stats" })], windows, messages, 2026)).toEqual([]);
    expect(validatedLocalCards([output({ section: "quiz" })], windows, messages, 2026)).toEqual([]);
    const wrap = analyze(messages, 2026);
    wrap.cards.push(...validatedLocalCards([output()], windows, messages, 2026));
    expect(wrap.cards.find((card) => card.stat)?.stat?.totalMessages).toBe(2);
  });
  it("rejects ungrounded dictionary phrases and measures real phrase counts locally", () => {
    const windows = selectLocalWindows(messages, 2026);
    expect(validatedLocalCards([output({ section: "dictionary", phrase: "moon picnic" })], windows, messages, 2026)).toEqual([]);
    expect(validatedLocalCards([output({ section: "dictionary", phrase: "emergency biscuits", phraseCount: 999 })], windows, messages, 2026)[0]?.phraseCount).toBe(2);
  });
  it("keeps local suggestions behind existing quote removal and alias curation", () => {
    const content = analyze(messages, 2026);
    content.cards.push(...validatedLocalCards([output()], selectLocalWindows(messages, 2026), messages, 2026));
    const draft = newDraft(content);
    draft.removedQuotes = ["m1", "m2"];
    draft.aliases = { Maya: "Friend" };
    const published = buildPublished(draft);
    expect(published.cards.some((card) => card.id.startsWith("local-"))).toBe(false);
    expect(published.participants).toEqual(["Friend", "Dev"]);
  });
  it("processes every window in the selected period with bounded context", () => {
    const rows = Array.from({ length: 24 }, (_, i): ParsedMessage => ({
      id: `row-${i}`, author: "Maya", date: new Date(2026, Math.floor(i / 2), 1 + i % 2),
      text: "a".repeat(1500), isMedia: false,
    }));
    rows.push({ ...messages[0] as ParsedMessage, id: "old", date: new Date(2025, 0, 1) });
    const windows = selectLocalWindows(rows, 2026);
    expect(windows.length).toBeGreaterThan(8);
    expect(windows.every((window) => JSON.stringify(window.messages).length <= 2200)).toBe(true);
    expect(windows.flatMap((window) => window.messages).some((message) => message.id === "old")).toBe(false);
    expect(new Date(windows[0]!.messages[0]!.date).getMonth()).toBe(0);
    expect(new Date(windows.at(-1)!.messages[0]!.date).getMonth()).toBe(11);
  });
  it("retains exchanges as well as one-sided messages", () => {
    const rows: ParsedMessage[] = [
      { id: "long", author: "Maya", date: new Date(2026, 0, 1, 9), text: "x".repeat(800), isMedia: false },
      { id: "exchange-1", author: "Maya", date: new Date(2026, 0, 2, 9), text: "We made it to the station!", isMedia: false },
      { id: "exchange-2", author: "Dev", date: new Date(2026, 0, 2, 9, 1), text: "And remembered the biscuits!", isMedia: false },
      ...Array.from({ length: 14 }, (_, i): ParsedMessage => ({ id: `later-${i}`, author: "Maya", date: new Date(2026, 1, 1 + i), text: "hello", isMedia: false })),
    ];
    const windows = selectLocalWindows(rows, 2026);
    expect(windows.flatMap((window) => window.messages).map((message) => message.id)).toEqual(rows.map((message) => message.id));
  });
  it("groups short messages across time gaps into fewer bounded model requests", () => {
    const rows = Array.from({ length: 12 }, (_, i): ParsedMessage => ({
      id: `short-${i}`, author: i % 2 ? "Dev" : "Maya", date: new Date(2026, 0, i + 1), text: `Message ${i}`, isMedia: false,
    }));
    const windows = selectLocalWindows(rows, 2026);
    expect(windows.length).toBeLessThan(rows.length);
    expect(windows.flatMap((window) => window.messages).map((message) => message.id)).toEqual(rows.map((message) => message.id));
    expect(windows.every((window) => JSON.stringify(window.messages).length <= 2200)).toBe(true);
  });
  it("does not silently discard the end of a long message", () => {
    const long = { ...messages[0]!, text: "a".repeat(800) + "important ending" };
    const fragments = selectLocalWindows([long], 2026).flatMap((window) => window.messages);
    expect(fragments.map((fragment) => fragment.text).join("")).toBe(long.text);
  });
  it("does not publish invented model titles or captions", () => {
    const cards = validatedLocalCards([output({ title: "A Paris wedding", caption: "They married in Paris." })], selectLocalWindows(messages, 2026), messages, 2026);
    expect(cards).toHaveLength(1);
    expect(messages.some((message) => message.text.includes(cards[0]!.title))).toBe(true);
    expect(cards[0]?.caption).toBe("");
  });
  it("builds quiz questions from the original quote instead of a model paraphrase", () => {
    const windows = selectLocalWindows(messages, 2026);
    const cards = validatedLocalCards([output({ section: "quiz", messageIds: ["m1"], question: "Who missed the flight to Paris?" })], windows, messages, 2026);
    expect(cards[0]?.quiz?.question).toContain(messages[0]?.text);
    expect(cards[0]?.quiz?.question).not.toContain("Paris");
  });
});

function enableGPU() {
  vi.stubGlobal("isSecureContext", true);
  vi.stubGlobal("navigator", { gpu: { requestAdapter: async () => ({ features: new Set(["shader-f16"]) }) } });
}
class FakeWorker {
  static last: FakeWorker | undefined;
  static getLatest(): FakeWorker | undefined { return FakeWorker.last; }
  onmessage: ((event: MessageEvent) => void) | null = null;
  onerror: ((event: ErrorEvent) => void) | null = null;
  postMessage = vi.fn();
  terminate = vi.fn();
  constructor() { FakeWorker.last = this; }
}
async function running(signal: AbortSignal) {
  enableGPU();
  vi.stubGlobal("Worker", FakeWorker);
  FakeWorker.last = undefined;
  const task = runLocalAnalysis(messages, 2026, signal, () => {});
  await vi.waitFor(() => expect(FakeWorker.last?.postMessage).toHaveBeenCalled());
  return { task, worker: FakeWorker.getLatest() };
}

describe("local engine lifecycle", () => {
  it("uses the 32-bit model when WebGPU is available without shader-f16", async () => {
    vi.stubGlobal("isSecureContext", true);
    vi.stubGlobal("navigator", { gpu: { requestAdapter: async () => ({ features: new Set() }) } });
    vi.stubGlobal("Worker", FakeWorker);
    FakeWorker.last = undefined;
    expect(await localGPUAvailable()).toBe(true);
    const task = runLocalAnalysis(messages, 2026, new AbortController().signal, () => {});
    await vi.waitFor(() => expect(FakeWorker.last?.postMessage).toHaveBeenCalled());
    const worker = FakeWorker.last!;
    expect(worker.postMessage.mock.calls[0]?.[0]).toMatchObject({ model: "Llama-3.2-1B-Instruct-q4f32_1-MLC" });
    worker.onmessage?.({ data: { type: "result", outputs: [output()] } } as MessageEvent);
    await expect(task).resolves.toMatchObject({ sampled: 2 });
  });
  it("does not download anything when WebGPU is unsupported", async () => {
    vi.stubGlobal("navigator", {});
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    expect(await localGPUAvailable()).toBe(false);
    await expect(runLocalAnalysis(messages, 2026, new AbortController().signal, () => {})).rejects.toThrow();
    expect(fetchSpy).not.toHaveBeenCalled();
  });
  it("passes chat only to the local Worker and releases it on completion", async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    const { task, worker } = await running(new AbortController().signal);
    if (!worker) throw new Error("Worker missing");
    const payload = worker.postMessage.mock.calls[0]?.[0] as { windows: LocalWindow[] };
    expect(payload.windows[0]?.messages[0]?.text).toBe(messages[0]?.text);
    worker.onmessage?.({ data: { type: "result", outputs: [output()] } } as MessageEvent);
    expect((await task).cards).toHaveLength(1);
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(worker.terminate).toHaveBeenCalledOnce();
  });
  it("limits suggestions from a long period while keeping moments from its beginning and end", async () => {
    enableGPU();
    vi.stubGlobal("Worker", FakeWorker);
    FakeWorker.last = undefined;
    const rows = Array.from({ length: 16 }, (_, i): ParsedMessage => ({
      id: `day-${i}`, author: "Maya", date: new Date(2026, 0, i + 1), text: `A memorable message number ${i} ${"x".repeat(1450)}`, isMedia: false,
    }));
    const task = runLocalAnalysis(rows, 2026, new AbortController().signal, () => {});
    await vi.waitFor(() => expect(FakeWorker.last?.postMessage).toHaveBeenCalled());
    const worker = FakeWorker.last!;
    const request = worker.postMessage.mock.calls[0]![0] as { windows: LocalWindow[]; months?: unknown };
    expect(request.windows).toHaveLength(16);
    expect(request.months).toBeUndefined();
    worker.onmessage?.({ data: { type: "result", outputs: rows.map((row) => output({ section: "little", messageIds: [row.id] })) } } as MessageEvent);
    const result = await task;
    expect(result.cards).toHaveLength(12);
    expect(result.sampled).toBe(16);
    expect(result.cards[0]?.quotes[0]?.id).toBe("day-0");
    expect(result.cards.at(-1)?.quotes[0]?.id).toBe("day-15");
    expect(result.moods.size).toBe(0);
  });
  it("cancels the download/inference Worker rather than leaving it running", async () => {
    const controller = new AbortController();
    const { task, worker } = await running(controller.signal);
    const rejection = expect(task).rejects.toMatchObject({ name: "AbortError" });
    controller.abort();
    await rejection;
    expect(worker?.terminate).toHaveBeenCalledOnce();
  });
  it("releases resources when the model fails", async () => {
    const { task, worker } = await running(new AbortController().signal);
    const rejection = expect(task).rejects.toThrow("Local AI unavailable");
    worker?.onmessage?.({ data: { type: "error" } } as MessageEvent);
    await rejection;
    expect(worker?.terminate).toHaveBeenCalledOnce();
  });
  it("times out a stalled model load and terminates its Worker", async () => {
    vi.useFakeTimers();
    enableGPU();
    vi.stubGlobal("Worker", FakeWorker);
    const task = runLocalAnalysis(messages, 2026, new AbortController().signal, () => {});
    const rejection = expect(task).rejects.toThrow("Local analysis timed out");
    await vi.advanceTimersByTimeAsync(15 * 60_000);
    await rejection;
    expect(FakeWorker.getLatest()?.terminate).toHaveBeenCalledOnce();
  });
});
