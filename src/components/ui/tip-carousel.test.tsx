// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { TipCarousel, TIP_ROTATION_MS } from "./tip-carousel";
const preference = vi.hoisted(() => ({ reduced: false }));
vi.mock("motion/react", async original => ({ ...await original<typeof import("motion/react")>(), useReducedMotion: () => preference.reduced }));
vi.mock("next/image", () => ({ default: () => null }));
const tips = ["First", "Second", "Third"].map((title, index) => ({ id: String(index), title, description: "Helpful information", action: "Read more", href: "/survivor/resources", image: "/sample.webp" }));
beforeEach(() => { preference.reduced = false; vi.useFakeTimers(); });
afterEach(() => { cleanup(); vi.useRealTimers(); Object.defineProperty(document, "visibilityState", { configurable: true, value: "visible" }); });
it("advances gently, then stays paused after manual navigation", () => {
  render(<TipCarousel tips={tips} />);
  act(() => vi.advanceTimersByTime(TIP_ROTATION_MS));
  expect(screen.getByRole("group", { name: "2 of 3: Second" })).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Next tip" }));
  expect(screen.getByRole("group", { name: "3 of 3: Third" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Play automatic tips" })).toBeInTheDocument();
  act(() => vi.advanceTimersByTime(TIP_ROTATION_MS * 3));
  expect(screen.getByRole("group", { name: "3 of 3: Third" })).toBeInTheDocument();
});
it("honours reduced motion and lets the reader navigate using the keyboard", () => {
  preference.reduced = true;
  render(<TipCarousel tips={tips} />);
  act(() => vi.advanceTimersByTime(TIP_ROTATION_MS * 3));
  expect(screen.getByRole("group", { name: "1 of 3: First" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Play automatic tips" })).toBeInTheDocument();
  fireEvent.keyDown(screen.getByRole("button", { name: "Next tip" }), { key: "ArrowLeft" });
  expect(screen.getByRole("group", { name: "3 of 3: Third" })).toBeInTheDocument();
  expect(screen.getByRole("status")).toHaveTextContent("Tip 3 of 3: Third");
});
it("pauses while the page is hidden and restarts with a full reading interval", () => {
  render(<TipCarousel tips={tips} />);
  act(() => {
    Object.defineProperty(document, "visibilityState", { configurable: true, value: "hidden" });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  act(() => vi.advanceTimersByTime(TIP_ROTATION_MS * 2));
  expect(screen.getByRole("group", { name: "1 of 3: First" })).toBeInTheDocument();
  act(() => {
    Object.defineProperty(document, "visibilityState", { configurable: true, value: "visible" });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  act(() => vi.advanceTimersByTime(TIP_ROTATION_MS));
  expect(screen.getByRole("group", { name: "2 of 3: Second" })).toBeInTheDocument();
});
