import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { QueryClient } from "@tanstack/react-query";
import { createMemoryHistory, createRouter, RouterProvider } from "@tanstack/react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { routeTree } from "@/routeTree.gen";

afterEach(() => { cleanup(); vi.restoreAllMocks(); });

describe("instant creation", () => {
  it("builds the sample wrap directly in the browser without remote AI", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const router = createRouter({ routeTree, history: createMemoryHistory({ initialEntries: ["/create"] }), context: { queryClient: new QueryClient() } });
    await router.load();
    render(<RouterProvider router={router} />);
    fireEvent.click(await screen.findByRole("button", { name: /try a sample chat/i }));
    const button = await screen.findByRole("button", { name: "Find our moments" });
    expect(screen.queryByText(/analyze with groq/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/find deeper moments on this device/i)).not.toBeInTheDocument();
    fireEvent.click(button);
    expect(await screen.findByRole("button", { name: /preview as recipient/i })).toBeInTheDocument();
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
