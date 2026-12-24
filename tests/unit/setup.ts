import { beforeEach, vi } from "vitest";

/** The app keeps everything in localStorage, so every test starts with an empty one, on 24 Dec 2026 at 18:10. */
const store = new Map<string, string>();
vi.stubGlobal("localStorage", {
  getItem: (key: string) => store.get(key) ?? null,
  setItem: (key: string, value: string) => void store.set(key, value),
  removeItem: (key: string) => void store.delete(key),
});
// Before the demo events are read: their dates count from today.
vi.useFakeTimers({ now: new Date("2026-12-24T18:10:00") });
beforeEach(() => {
  store.clear();
  vi.setSystemTime(new Date("2026-12-24T18:10:00"));
});
