"use client";

import { useSyncExternalStore } from "react";
import { save } from "./save-queue";

/**
 * The browser's copy of a student's lesson progress: which activities are
 * done, each one's passing code (later activities preload it), story notes
 * read, and unsent drafts. Loaded from and saved to their account by
 * account-sync.ts (drafts stay in the browser).
 */

export type LocalProgress = {
  done: Record<string, { version: number; at: string }>;
  /** Passing code per activity id (used as `preload` by later activities). */
  passingCode: Record<string, string>;
  drafts: Record<string, string>;
  /** Story notes already read, e.g. "briefing:web" or "intro:web/http". */
  seen: Record<string, string>;
};

const KEY = "pytrek:progress:v1";
const EVENT = "pytrek-progress";
const EMPTY: LocalProgress = { done: {}, passingCode: {}, drafts: {}, seen: {} };

let cachedRaw: string | null | undefined;
let cachedValue: LocalProgress = EMPTY;

function read(): LocalProgress {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(KEY);
  } catch {
    // Storage blocked (private mode, etc.): progress just won't persist.
  }
  if (raw === cachedRaw) return cachedValue;
  cachedRaw = raw;
  try {
    const parsed = raw ? JSON.parse(raw) : {};
    cachedValue = { ...EMPTY, ...parsed };
  } catch {
    cachedValue = EMPTY;
  }
  return cachedValue;
}

function write(update: (p: LocalProgress) => LocalProgress) {
  const next = update(read());
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    cachedRaw = undefined;
    cachedValue = next; // keep it for this page visit at least
  }
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

/** Current progress; empty during server rendering. */
export function useLocalProgress(): LocalProgress {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

export function markDone(id: string, version: number, passingCode?: string) {
  write((p) => ({
    ...p,
    // Keep the first time, so passing again doesn't reorder the case board.
    done: { ...p.done, [id]: { version, at: p.done[id]?.at ?? new Date().toISOString() } },
    passingCode: passingCode === undefined ? p.passingCode : { ...p.passingCode, [id]: passingCode },
  }));
}

/** Remember that a story note was read (so it isn't forced on the next visit). */
export function markSeen(key: string) {
  write((p) => ({ ...p, seen: { ...p.seen, [key]: new Date().toISOString() } }));
  // Keys look like "briefing:web" or "intro:web/http"; the expedition comes first.
  const expeditionId = key.split(":")[1]?.split("/")[0];
  if (expeditionId) save(`seen:${key}`, "POST", `/api/me/${expeditionId}`, () => ({ kind: "seen", key }));
}

/** Replace the browser's copy with the account's (keeps drafts). */
export function replaceProgress(p: Pick<LocalProgress, "done" | "passingCode" | "seen">) {
  write((old) => ({ ...old, ...p }));
}

export function saveDraft(id: string, code: string) {
  write((p) => ({ ...p, drafts: { ...p.drafts, [id]: code } }));
}

export function clearDraft(id: string) {
  write((p) => {
    const drafts = { ...p.drafts };
    delete drafts[id];
    return { ...p, drafts };
  });
}
