import "@testing-library/jest-dom/vitest";

globalThis.ResizeObserver = class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

if (typeof Document !== "undefined") Document.prototype.getAnimations = () => [];
if (typeof Element !== "undefined") Element.prototype.getAnimations = () => [];
