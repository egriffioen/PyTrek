"use client";

import { useSyncExternalStore } from "react";
import { save } from "./save-queue";

/**
 * The student's field notebook: the browser's copy, saved to their account
 * page by page (and loaded from it by account-sync.ts).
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
/** `question` is the lesson's suggestion, when the page came from one. */
export type NotebookPage = PageBase & { text: string; question?: string };

const KEY = "pytrek:notebook:v1";
const EVENT = "pytrek-notebook";
const EMPTY: NotebookPage[] = [];

let cachedRaw: string | null | undefined;
let cachedPages: NotebookPage[] = EMPTY;

/** End-of-lesson write-ups (removed 11/25/2026) become ordinary pages. */
function fromOld(page: NotebookPage & { answers?: { prompt: string; text: string }[] }): NotebookPage {
  if (!page.answers) return page;
  const { answers, ...rest } = page;
  return { ...rest, text: answers.filter((a) => a.text.trim()).map((a) => `${a.prompt}\n${a.text}`).join("\n\n") };
}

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
    cachedPages = Array.isArray(parsed?.pages) ? parsed.pages.map(fromOld) : EMPTY;
  } catch {
    cachedPages = EMPTY;
  }
  return cachedPages;
}

/** Save to the account: changed pages after a pause in typing, deleted pages right away. */
function sendChanges(before: NotebookPage[], after: NotebookPage[]) {
  const now = new Map(after.map((p) => [p.id, p]));
  for (const p of after)
    if (before.find((b) => b.id === p.id) !== p)
      save(`note:${p.id}`, "PUT", `/api/me/notes/${encodeURIComponent(p.id)}`, () => now.get(p.id), 800);
  for (const p of before) if (!now.has(p.id)) save(`note:${p.id}`, "DELETE", `/api/me/notes/${encodeURIComponent(p.id)}`, () => undefined);
}

/** Replace the browser's copy with the account's. */
export function replacePages(pages: NotebookPage[]) {
  write(() => pages, false);
}

function write(update: (pages: NotebookPage[]) => NotebookPage[], send = true) {
  const before = read();
  const pages = update(before);
  if (send) sendChanges(before, pages);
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

/** Start a page, or a page answering a lesson's question. Returns its id. */
export function addPage(stamp: NoteStamp, section: NoteSection, suggested?: { id: string; title: string; question: string }): string {
  const id = suggested?.id ?? `note:${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  write((pages) => [...pages, { id, title: suggested?.title ?? "", question: suggested?.question, text: "", stamp, section, createdAt: new Date().toISOString() }]);
  return id;
}

export function editPage(id: string, change: { title?: string; text?: string }) {
  write((pages) => pages.map((p) => (p.id === id ? { ...p, ...change } : p)));
}

export function deletePage(id: string) {
  write((pages) => pages.filter((p) => p.id !== id));
}

/** Throw away a page that was started but left empty (a question's page has a title from the start). */
export function dropIfBlank(id: string) {
  const page = read().find((p) => p.id === id);
  if (page && !page.text.trim() && (page.question || !page.title.trim())) deletePage(id);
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
