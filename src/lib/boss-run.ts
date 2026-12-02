"use client";

import { useSyncExternalStore } from "react";
import type { Difficulty } from "./content";
import { save } from "./save-queue";

/**
 * The fight in progress. Every turn is saved, including when the current
 * question's time runs out, so leaving the page, reloading, or opening another
 * tab picks up the same fight with the clock still running.
 * The browser's copy; every change is also saved to the student's account,
 * which records each finished fight (src/lib/user-data.ts).
 */
export type BossRun = {
  /** Identifies this fight; restarting starts a new one. */
  id?: string;
  startedAt?: string;
  phase: "choose" | "question" | "result" | "won" | "lost";
  systems: number[];
  target: number;
  you: number;
  /** Question ids already asked in this fight. */
  asked: string[];
  right: number;
  total: number;
  level: Difficulty;
  questionId: string | null;
  /** When the current question's time runs out (ms since 1970). */
  deadline: number;
  /** What they've typed so far on a code question. */
  code: string | null;
  result: { right: boolean; timedOut: boolean; damage: number; shutDown: boolean; /** Their choice, if multiple choice. */ chosen?: string; /** Gave up on a code question. */ gaveUp?: boolean } | null;
  /** A system with too few questions left to take it offline. */
  stuck: string | null;
  /** The game-over glitch and taunt have played (they play once per loss). */
  endingShown?: boolean;
  /** Every answer so far, saved with the fight (bossRuns.questions). */
  answers?: { questionId: string; level: Difficulty; right: boolean; timedOut: boolean; ms: number }[];
};

const EVENT = "pytrek-boss-run";
const keyFor = (expeditionId: string) => `pytrek:boss-run:v1:${expeditionId}`;
const cache = new Map<string, { raw: string | null; run: BossRun | null }>();

export function readRun(expeditionId: string): BossRun | null {
  const old = cache.get(expeditionId);
  let raw: string | null;
  try {
    raw = window.localStorage.getItem(keyFor(expeditionId));
  } catch {
    return old?.run ?? null; // Storage blocked: the fight lasts for this visit only.
  }
  if (old && old.raw === raw) return old.run;
  let run: BossRun | null = null;
  try {
    run = raw ? (JSON.parse(raw) as BossRun) : null;
  } catch {}
  cache.set(expeditionId, { raw, run });
  return run;
}

export function writeRun(expeditionId: string, run: BossRun, send = true) {
  if (send) {
    const ended = run.phase === "won" || run.phase === "lost";
    save(`boss:${expeditionId}`, "POST", `/api/me/${expeditionId}`, () => ({ kind: "boss", run }), ended ? 0 : 400);
  }
  let raw: string | null = JSON.stringify(run);
  try {
    window.localStorage.setItem(keyFor(expeditionId), raw);
  } catch {
    // Couldn't save: remember what storage still holds, so readRun keeps this run.
    raw = cache.get(expeditionId)?.raw ?? null;
  }
  cache.set(expeditionId, { raw, run });
  window.dispatchEvent(new Event(EVENT));
}

/** Replace the browser's copy with the account's. */
export function setRunFromServer(expeditionId: string, run: BossRun | null) {
  if (run) return writeRun(expeditionId, run, false);
  try {
    window.localStorage.removeItem(keyFor(expeditionId));
  } catch {}
  cache.set(expeditionId, { raw: null, run: null });
  window.dispatchEvent(new Event(EVENT));
}

export function useBossRun(expeditionId: string): BossRun | null {
  return useSyncExternalStore(
    (f) => {
      window.addEventListener(EVENT, f);
      window.addEventListener("storage", f);
      return () => {
        window.removeEventListener(EVENT, f);
        window.removeEventListener("storage", f);
      };
    },
    () => readRun(expeditionId),
    () => null,
  );
}
