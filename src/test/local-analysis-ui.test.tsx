import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LocalAnalysis } from "@/components/wrap/LocalAnalysis";

const engine = vi.hoisted(() => ({ localGPUAvailable: vi.fn(), runLocalAnalysis: vi.fn() }));
vi.mock("@/lib/local-analysis-engine", () => engine);
afterEach(() => { cleanup(); vi.resetAllMocks(); });

describe("local analysis consent and fallback", () => {
  it("does not start a model download without explicit consent", async () => {
    engine.localGPUAvailable.mockResolvedValue(true);
    render(<LocalAnalysis messages={[]} year={2026} onComplete={vi.fn()} onInstant={vi.fn()} />);
    const start = await screen.findByRole("button", { name: "Find deeper moments on this device" });
    fireEvent.click(start);
    expect(engine.runLocalAnalysis).not.toHaveBeenCalled();
    engine.runLocalAnalysis.mockResolvedValue({ cards: [], sampled: 0 });
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(start);
    await waitFor(() => expect(engine.runLocalAnalysis).toHaveBeenCalledOnce());
  });
  it("keeps the instant workflow available on unsupported devices", async () => {
    engine.localGPUAvailable.mockResolvedValue(false);
    const instant = vi.fn();
    render(<LocalAnalysis messages={[]} year={2026} onComplete={vi.fn()} onInstant={instant} />);
    await waitFor(() => expect(engine.localGPUAvailable).toHaveBeenCalled());
    fireEvent.click(screen.getByRole("button", { name: "Find our moments" }));
    expect(instant).toHaveBeenCalledOnce();
    expect(engine.runLocalAnalysis).not.toHaveBeenCalled();
  });
  it("aborts pending analysis when navigating away", async () => {
    engine.localGPUAvailable.mockResolvedValue(true);
    engine.runLocalAnalysis.mockReturnValue(new Promise(() => {}));
    const { unmount } = render(<LocalAnalysis messages={[]} year={2026} onComplete={vi.fn()} onInstant={vi.fn()} />);
    const start = await screen.findByRole("button", { name: "Find deeper moments on this device" });
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(start);
    await waitFor(() => expect(engine.runLocalAnalysis).toHaveBeenCalledOnce());
    const signal = engine.runLocalAnalysis.mock.calls[0]?.[2] as AbortSignal;
    unmount();
    expect(signal.aborted).toBe(true);
  });
  it("passes validated suggestions to review after explicit consent", async () => {
    engine.localGPUAvailable.mockResolvedValue(true);
    const cards = [{ id: "local-1", section: "remember" as const, title: "The train delay", caption: "Emergency biscuits packed.", quotes: [] }];
    engine.runLocalAnalysis.mockResolvedValue({ cards, sampled: 2 });
    const complete = vi.fn();
    render(<LocalAnalysis messages={[]} year={2026} onComplete={complete} onInstant={vi.fn()} />);
    const start = await screen.findByRole("button", { name: "Find deeper moments on this device" });
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(start);
    await waitFor(() => expect(complete).toHaveBeenCalledWith(cards, 2, expect.any(Map)));
  });
  it("skipping a pending download aborts it before using instant analysis", async () => {
    engine.localGPUAvailable.mockResolvedValue(true);
    engine.runLocalAnalysis.mockReturnValue(new Promise(() => {}));
    const instant = vi.fn();
    render(<LocalAnalysis messages={[]} year={2026} onComplete={vi.fn()} onInstant={instant} />);
    const start = await screen.findByRole("button", { name: "Find deeper moments on this device" });
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(start);
    await waitFor(() => expect(engine.runLocalAnalysis).toHaveBeenCalledOnce());
    const signal = engine.runLocalAnalysis.mock.calls[0]?.[2] as AbortSignal;
    fireEvent.click(screen.getByRole("button", { name: "Skip AI & use instant analysis" }));
    expect(signal.aborted).toBe(true);
    expect(instant).toHaveBeenCalledOnce();
  });
});