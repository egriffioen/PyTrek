"use client";

import { useRef, useState } from "react";
import type { NotebookTabs } from "@/lib/content";
import {
  addPage,
  deletePage,
  editPage,
  sameSection,
  saveAnswer,
  sectionOf,
  showNotebook,
  useNotebook,
  useNotebookView,
  type NotebookPage,
  type NoteSection,
  type NoteStamp,
} from "@/lib/notebook";
import { Answers, NoCopyOut, Stamp, WRITE } from "./page-parts";
import { COVER, PAPER, RULED, SideSpiral, TAB_COLORS } from "./spiral";

const RULED_EDGE = { backgroundImage: "repeating-linear-gradient(transparent 0 13px, #c9d8e2 13px 14px)" } as const;

/**
 * The slide-out field notebook, drawn as a spiral notebook: tabs along the top
 * for each expedition, and down the side for that expedition's lessons.
 */
export function FieldNotebook({ stamp, tabs }: { stamp: NoteStamp; tabs: NotebookTabs }) {
  const pages = useNotebook();
  const { open, pageId } = useNotebookView();
  const here: NoteSection = { expeditionId: stamp.expeditionId, lessonId: stamp.lessonId };
  const [tab, setTab] = useState<NoteSection>(here);
  const openButton = useRef<HTMLButtonElement>(null);

  const page = pages.find((p) => p.id === pageId) ?? null;
  const section = page ? sectionOf(page) : tab;
  const expedition = tabs.find((e) => e.id === section.expeditionId) ?? tabs[0];
  const lesson = expedition.lessons.find((l) => l.id === section.lessonId);
  const sectionPages = pages
    .filter((p) => sameSection(sectionOf(p), section))
    .sort((a, b) => Number(a.kind === "note") - Number(b.kind === "note"));
  const sideTabs = [{ id: undefined, tab: "General", title: `General notes: ${expedition.title}` }, ...expedition.lessons];

  function close() {
    showNotebook({ open: false });
    // The button is hidden while the notebook is open; focus it once it's back.
    setTimeout(() => openButton.current?.focus(), 0);
  }
  function turnTo(next: NoteSection) {
    setTab(next);
    showNotebook({ pageId: null });
  }
  function goToPage(id: string) {
    setTab(section);
    showNotebook({ pageId: id });
  }

  if (!open)
    return (
      <button
        ref={openButton}
        type="button"
        aria-label="Open your field notebook"
        title="Field notebook"
        onClick={() => showNotebook({ open: true })}
        className={`fixed bottom-6 right-0 z-40 h-27 w-16 translate-x-9 rounded-l-lg py-2 pl-2 transition-transform hover:translate-x-1 focus-visible:translate-x-1 focus-visible:outline-3 focus-visible:outline-emerald-900 motion-reduce:transition-none md:bottom-auto md:top-1/2 md:h-48 md:-translate-y-1/2 md:translate-x-4 md:hover:translate-x-1 md:focus-visible:translate-x-1 ${COVER}`}
      >
        {/* The notebook's edge, peeking in from the side of the page. */}
        <SideSpiral />
        <span aria-hidden className="ml-2 block h-full bg-[#fffdf3]" style={RULED_EDGE} />
      </button>
    );

  return (
    <>
      {/* On wide screens the page moves over, so nothing is covered. */}
      <style>{`@media (min-width: 64rem) { body { padding-right: 29rem } }`}</style>
      <aside
        aria-label="Field notebook"
        onKeyDown={(e) => e.key === "Escape" && close()}
        className={`fixed inset-y-0 right-0 z-50 flex w-full flex-col py-3 pl-2 pr-0 text-stone-900 sm:w-[29rem] ${COVER}`}
      >
        <div className="flex items-end justify-between gap-2 pl-9 pr-12">
          <div className="flex min-w-0 items-end gap-1 overflow-x-auto" role="group" aria-label="Expeditions">
            {tabs.map((e, i) => (
              <button
                key={e.id}
                type="button"
                aria-pressed={e.id === expedition.id}
                title={e.title}
                onClick={() => turnTo({ expeditionId: e.id, lessonId: e.id === here.expeditionId ? here.lessonId : undefined })}
                className={`whitespace-nowrap rounded-t-lg px-4 text-sm font-semibold ${e.id === expedition.id ? "py-2" : "py-1"}`}
                style={{ background: TAB_COLORS[i % TAB_COLORS.length] }}
              >
                {e.tab}
              </button>
            ))}
          </div>
          <button type="button" autoFocus onClick={close} className="mb-1 rounded px-2 py-1 text-sm font-medium text-white underline hover:bg-white/15">
            Close
          </button>
        </div>

        <div className="flex min-h-0 flex-1">
          <div className="relative flex min-w-0 flex-1 pl-4">
            <SideSpiral />
            <div className={`flex min-w-0 flex-1 flex-col rounded-r-md ${PAPER}`}>
              <div className="flex-1 overflow-y-auto py-5 pl-9 pr-4">
                {page ? (
                  <PageEditor
                    key={page.id}
                    page={page}
                    pages={sectionPages}
                    goToPage={goToPage}
                    onContents={() => turnTo(section)}
                  />
                ) : (
                  <Contents
                    heading={lesson?.tab ?? "General"}
                    subheading={lesson ? `Lesson ${expedition.lessons.indexOf(lesson) + 1}: ${lesson.title}` : expedition.title}
                    pages={sectionPages}
                    goToPage={goToPage}
                    onNew={() => goToPage(addPage(stamp, section))}
                  />
                )}
              </div>
            </div>
          </div>
          <div role="group" aria-label="Lessons" className="relative z-0 flex w-9 flex-none flex-col gap-1 py-3 pl-2">
            {sideTabs.map((t, i) => {
              const active = t.id === section.lessonId;
              return (
                <button
                  key={t.id ?? "general"}
                  type="button"
                  aria-pressed={active}
                  title={t.title}
                  onClick={() => turnTo({ expeditionId: expedition.id, lessonId: t.id })}
                  className={`min-h-0 flex-1 overflow-hidden rounded-r-lg text-xs [writing-mode:vertical-rl] focus-visible:outline-2 focus-visible:outline-white ${
                    active ? "w-7 font-bold" : "w-6 font-medium hover:w-7"
                  }`}
                  style={{ background: TAB_COLORS[i % TAB_COLORS.length] }}
                >
                  {t.tab}
                </button>
              );
            })}
          </div>
        </div>
      </aside>
    </>
  );
}

function Contents({
  heading,
  subheading,
  pages,
  goToPage,
  onNew,
}: {
  heading: string;
  subheading: string;
  pages: NotebookPage[];
  goToPage: (id: string) => void;
  onNew: () => void;
}) {
  return (
    <div>
      <h2 className="font-ranger text-3xl text-emerald-900">{heading}</h2>
      <p className="text-sm text-stone-600">{subheading}</p>
      <ul className="mt-4">
        {pages.map((p) => (
          <li key={p.id} className="border-b border-[#c9d8e2]">
            <button type="button" onClick={() => goToPage(p.id)} className="block w-full px-1 py-2 text-left hover:bg-amber-100/60">
              <span className="block break-words font-ranger text-lg leading-tight">{p.title.trim() || "Untitled page"}</span>
              <span className="block text-xs text-stone-600">{p.kind === "writeup" ? "Lesson write-up" : (p.stamp.step ?? "General")}</span>
            </button>
          </li>
        ))}
      </ul>
      {pages.length === 0 && <p className="text-stone-600">Nothing written here yet.</p>}
      <button type="button" onClick={onNew} className="mt-4 rounded-lg bg-emerald-700 px-4 py-2 font-medium text-white hover:bg-emerald-800">
        New page
      </button>
    </div>
  );
}

function PageEditor({
  page,
  pages,
  goToPage,
  onContents,
}: {
  page: NotebookPage;
  pages: NotebookPage[];
  goToPage: (id: string) => void;
  onContents: () => void;
}) {
  const [confirming, setConfirming] = useState(false);
  const at = pages.findIndex((p) => p.id === page.id);
  return (
    <NoCopyOut>
      <input
        aria-label="Page title"
        autoFocus={!page.title}
        value={page.title}
        onChange={(e) => editPage(page.id, { title: e.target.value })}
        placeholder="Page title"
        className="w-full border-0 border-b-2 border-red-300 bg-transparent px-1 pb-1 font-ranger text-2xl text-stone-900 placeholder:text-stone-500 focus:outline-2 focus:outline-emerald-700"
      />
      <div className="mt-3">
        <Stamp stamp={page.stamp} createdAt={page.createdAt} />
      </div>
      {page.kind === "note" ? (
        <textarea
          aria-label="Notes"
          value={page.text}
          onChange={(e) => editPage(page.id, { text: e.target.value })}
          placeholder="Your notes"
          spellCheck={false}
          className={`${WRITE} mt-3 min-h-[24rem]`}
          style={RULED}
        />
      ) : (
        <Answers
          idPrefix="panel"
          prompts={page.answers.map((a) => a.prompt)}
          answers={page.answers.map((a) => a.text)}
          onChange={(i, text) => saveAnswer(page.stamp, page.answers.map((a) => a.prompt), i, text)}
        />
      )}
      <nav aria-label="Notebook pages" className="mt-4 flex items-center justify-between text-sm text-emerald-900">
        <button type="button" disabled={at <= 0} onClick={() => goToPage(pages[at - 1].id)} className="underline disabled:opacity-40">
          Previous
        </button>
        <span className="text-stone-600">
          Page {at + 1} of {pages.length}
        </span>
        <button type="button" disabled={at >= pages.length - 1} onClick={() => goToPage(pages[at + 1].id)} className="underline disabled:opacity-40">
          Next
        </button>
      </nav>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm">
        <button type="button" onClick={onContents} className="text-emerald-900 underline">
          All pages in this tab
        </button>
        {confirming ? (
          <span className="flex items-center gap-3">
            Delete this page?
            <button type="button" onClick={() => setConfirming(false)} className="underline">
              Keep it
            </button>
            <button
              type="button"
              onClick={() => {
                onContents();
                deletePage(page.id);
              }}
              className="rounded bg-red-800 px-3 py-1 font-medium text-white hover:bg-red-900"
            >
              Delete
            </button>
          </span>
        ) : (
          <button type="button" onClick={() => setConfirming(true)} className="text-stone-600 underline hover:text-red-800">
            Delete page
          </button>
        )}
      </div>
    </NoCopyOut>
  );
}
