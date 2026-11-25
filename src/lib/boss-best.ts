"use client";

import { useSyncExternalStore } from "react";

/** TEMPORARY, like local-progress.ts: the best boss win, kept in this browser until it's saved to MongoDB. */
const KEY = "pytrek:boss:v1";
const EVENT = "pytrek-boss";

function read(): Record<string, number> {
  try {
    return JSON.parse(window.localStorage.getItem(KEY) ?? "{}");
  } catch {
    return {};
  }
}

/** Best percent correct in a winning fight, or null. */
export function useBossBest(expeditionId: string): number | null {
  return useSyncExternalStore(
    (f) => {
      window.addEventListener(EVENT, f);
      window.addEventListener("storage", f);
      return () => {
        window.removeEventListener(EVENT, f);
        window.removeEventListener("storage", f);
      };
    },
    () => read()[expeditionId] ?? null,
    () => null,
  );
}

export function saveBossWin(expeditionId: string, percent: number) {
  const all = read();
  try {
    window.localStorage.setItem(KEY, JSON.stringify({ ...all, [expeditionId]: Math.max(all[expeditionId] ?? 0, percent) }));
  } catch {}
  window.dispatchEvent(new Event(EVENT));
}
