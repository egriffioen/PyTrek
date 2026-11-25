"use client";

import { useSyncExternalStore } from "react";

/**
 * The student's field notebook. TEMPORARY, like local-progress.ts: kept in this
 * browser's localStorage until progress is saved to MongoDB.
 */

/** Where the student was working when they started a page. */
export type NoteStamp = {
  expeditionId: string;
  expedition: string;
  lessonId?: string;
  lessonNumber?: number;
  lesson?: string;
  /** e.g. "Checkpoint 2: Knock on the door" */
  step?: string;
};

/** The tab a page is filed under; no lessonId means the expedition's General tab. */
export type NoteSection = { expeditionId: string; lessonId?: string };

type PageBase = { id: string; title: string; stamp: NoteStamp; section?: NoteSection; createdAt: string };
export type NotePage = PageBase & { kind: "note"; text: string };
/** The end-of-lesson page. Prompts are saved with it so it can be read anywhere. */
export type WriteUpPage = PageBase & { kind: "writeup"; answers: { prompt: string; text: string }[] };
export type NotebookPage = NotePage | WriteUpPage;

const KEY = "pytrek:notebook:v1";
const EVENT = "pytrek-notebook";
const EMPTY: NotebookPage[] = [];

let cachedRaw: string | null | undefined;
let cachedPages: NotebookPage[] = EMPTY;

function read(): NotebookPage[] {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(KEY);
  } catch {
    return cachedPages; // Storage blocked: keep pages for this visit only.
  }
  if (raw === cachedRaw) return cachedPages;
  cachedRaw = raw;
  try {
    const parsed = raw ? JSON.parse(raw) : null;
    cachedPages = Array.isArray(parsed?.pages) ? parsed.pages : EMPTY;
  } catch {
    cachedPages = EMPTY;
  }
  return cachedPages;
}

function write(update: (pages: NotebookPage[]) => NotebookPage[]) {
  const pages = update(read());
  try {
    window.localStorage.setItem(KEY, JSON.stringify({ pages }));
  } catch {
    // Storage full or blocked: the pages still last for this visit. Remember
    // what storage holds now, so read() doesn't replace them with it.
  }
  try {
    cachedRaw = window.localStorage.getItem(KEY);
  } catch {}
  cachedPages = pages;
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

/** All pages, oldest first; empty during server rendering. */
export function useNotebook(): NotebookPage[] {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

export const sectionOf = (page: NotebookPage): NoteSection => page.section ?? { expeditionId: page.stamp.expeditionId, lessonId: page.stamp.lessonId };
export const sameSection = (a: NoteSection, b: NoteSection) => a.expeditionId === b.expeditionId && a.lessonId === b.lessonId;

export function addPage(stamp: NoteStamp, section: NoteSection): string {
  const id = `note:${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  write((pages) => [...pages, { id, kind: "note", title: "", text: "", stamp, section, createdAt: new Date().toISOString() }]);
  return id;
}

export function editPage(id: string, change: { title?: string; text?: string }) {
  write((pages) => pages.map((p) => (p.id === id ? { ...p, ...change } : p)));
}

export function deletePage(id: string) {
  write((pages) => pages.filter((p) => p.id !== id));
}

/** Throw away a page that was started but left empty. */
export function dropIfBlank(id: string) {
  const page = read().find((p) => p.id === id);
  if (page?.kind === "note" && !page.title.trim() && !page.text.trim()) deletePage(id);
}

export const writeUpId = (stamp: NoteStamp) => `writeup:${stamp.expeditionId}/${stamp.lessonId}`;

/** Save one answer on a lesson's write-up, starting the page if needed. */
export function saveAnswer(stamp: NoteStamp, prompts: string[], index: number, text: string) {
  const id = writeUpId(stamp);
  write((pages) => {
    const old = pages.find((p) => p.id === id);
    const saved = old?.kind === "writeup" ? old.answers : [];
    const answers = prompts.map((prompt, i) => ({ prompt, text: i === index ? text : (saved[i]?.text ?? "") }));
    const page: WriteUpPage = {
      id,
      kind: "writeup",
      title: `What I learned: ${stamp.lesson}`,
      stamp,
      createdAt: old?.createdAt ?? new Date().toISOString(),
      answers,
    };
    return old ? pages.map((p) => (p.id === id ? { ...page, title: old.title } : p)) : [...pages, page];
  });
}

// ---- Whether the notebook is open, and to which page (kept between pages of the site) ----

type View = { open: boolean; pageId: string | null };
const CLOSED: View = { open: false, pageId: null };
let view: View = CLOSED;
const viewListeners = new Set<() => void>();

export function showNotebook(next: Partial<View>) {
  if (view.pageId && (next.open === false || (next.pageId !== undefined && next.pageId !== view.pageId))) dropIfBlank(view.pageId);
  view = { ...view, ...next };
  viewListeners.forEach((f) => f());
}

export function useNotebookView(): View {
  return useSyncExternalStore(
    (f) => {
      viewListeners.add(f);
      return () => viewListeners.delete(f);
    },
    () => view,
    () => CLOSED,
  );
}
