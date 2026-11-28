"use client";

import { useEffect, useSyncExternalStore } from "react";
import { setBossBest } from "./boss-best";
import { setRunFromServer, type BossRun } from "./boss-run";
import { replaceProgress } from "./local-progress";
import { replacePages, type NotebookPage } from "./notebook";
import { save } from "./save-queue";

/**
 * Keeps the browser's copy of a student's work in step with their account.
 * The pages read and write the browser copy (fast, works offline for a
 * moment); this loads it from MongoDB when a page opens and sends every
 * change back. The account is the source of truth.
 */

const USER_KEY = "pytrek:user";
const ready = new Set<string>();
const failed = new Set<string>();
const loading = new Map<string, Promise<void>>();
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((f) => f());

/** Another student used this browser: forget their copy before loading ours. */
function claimBrowser(userId: string) {
  try {
    if (window.localStorage.getItem(USER_KEY) === userId) return;
    for (const key of Object.keys(window.localStorage)) if (key.startsWith("pytrek:")) window.localStorage.removeItem(key);
    window.localStorage.setItem(USER_KEY, userId);
  } catch {}
}

async function load(userId: string, expeditionId: string) {
  claimBrowser(userId);
  for (let attempt = 0; ; attempt++) {
    try {
      const res = await fetch(`/api/me/${expeditionId}`, { cache: "no-store" });
      if (res.status === 401) {
        // Outside React (a shared loader), so a full page load is simplest here.
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        window.location.assign(`/sign-in?next=${encodeURIComponent(window.location.pathname)}`);
        return;
      }
      if (!res.ok) throw new Error(String(res.status));
      const state = (await res.json()) as {
        done: Record<string, { version: number; at: string }>;
        passingCode: Record<string, string>;
        seen: Record<string, string>;
        notes: NotebookPage[];
        boss: { best: number | null; run: BossRun | null };
      };
      replaceProgress({ done: state.done, passingCode: state.passingCode, seen: state.seen });
      replacePages(state.notes);
      setBossBest(expeditionId, state.boss.best);
      setRunFromServer(expeditionId, state.boss.run);
      return;
    } catch {
      if (attempt >= 2) throw new Error("Couldn't load your saved work.");
      await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)));
    }
  }
}

/** True once this student's saved work is loaded into the page. */
export function useAccountSync(userId: string, expeditionId: string): { ready: boolean; failed: boolean } {
  const key = `${userId}/${expeditionId}`;
  useEffect(() => {
    if (ready.has(key) || loading.has(key)) return;
    const job = load(userId, expeditionId)
      .then(() => {
        ready.add(key);
      })
      .catch(() => {
        failed.add(key);
      })
      .finally(() => {
        loading.delete(key);
        notify();
      });
    loading.set(key, job);
  }, [key, userId, expeditionId]);
  const state = useSyncExternalStore(
    (f) => {
      listeners.add(f);
      return () => listeners.delete(f);
    },
    () => (ready.has(key) ? "ready" : failed.has(key) ? "failed" : "loading"),
    () => "loading",
  );
  return { ready: state === "ready", failed: state === "failed" };
}

/** One run of an activity, right or wrong. */
export function sendAttempt(expeditionId: string, activityId: string, correct: boolean, code?: string, hintsUsed = 0) {
  save(`attempt:${activityId}:${Date.now()}`, "POST", `/api/me/${expeditionId}`, () => ({ kind: "attempt", activityId, correct, code, hintsUsed }));
}
