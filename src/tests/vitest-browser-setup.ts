import { afterEach, vi } from "vitest";

declare const __VITEST_ENV__: Record<string, string>;

// Vitest Browser Mode runs in a real browser where there is no `process`
// global, but Next.js internals and `~/lib/env` read `process.env` at import
// time. Recreate a minimal `process` shim with the values loaded from `.env*`
// so modules behave the same way as they do under jsdom.
if (typeof globalThis.process === "undefined") {
  Object.assign(globalThis, {
    process: {
      env: {
        NODE_ENV: "test",
        ...__VITEST_ENV__,
      },
      browser: true,
      cwd: () => "/",
      nextTick: (callback: () => void) => queueMicrotask(callback),
      platform: "browser",
      version: "",
      versions: {},
    },
  });
}

afterEach(() => {
  vi.clearAllTimers();
});
