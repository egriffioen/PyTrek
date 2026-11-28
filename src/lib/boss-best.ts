"use client";

import { useSyncExternalStore } from "react";

/** The best boss win: the browser's copy of what the account has (the server records wins itself). */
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

export function setBossBest(expeditionId: string, percent: number | null) {
  const all = read();
  if (percent === null) delete all[expeditionId];
  else all[expeditionId] = percent;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(all));
  } catch {}
  window.dispatchEvent(new Event(EVENT));
}

export function saveBossWin(expeditionId: string, percent: number) {
  const all = read();
  try {
    window.localStorage.setItem(KEY, JSON.stringify({ ...all, [expeditionId]: Math.max(all[expeditionId] ?? 0, percent) }));
  } catch {}
  window.dispatchEvent(new Event(EVENT));
}
