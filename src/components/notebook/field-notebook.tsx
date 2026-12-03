"use client";

import { useEffect, useRef, useState } from "react";
import type { NotebookTabs } from "@/lib/content";
import {
  addPage,
  deletePage,
  editPage,
  sameSection,
  sectionOf,
  showNotebook,
  useNotebook,
  useNotebookView,
  type NotebookPage,
  type NoteSection,
  type NoteStamp,
} from "@/lib/notebook";
import { notebookFileName, notebookMarkdown } from "@/lib/notebook-export";
import { NoCopyOut, Stamp, WRITE } from "./page-parts";
import { COVER, NotebookMark, PAPER, RULED, SideSpiral, TAB_COLORS } from "./spiral";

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
  const closeButton = useRef<HTMLButtonElement>(null);

  const page = pages.find((p) => p.id === pageId) ?? null;
  const section = page ? sectionOf(page) : tab;
  const expedition = tabs.find((e) => e.id === section.expeditionId) ?? tabs[0];
  const lesson = expedition.lessons.find((l) => l.id === section.lessonId);
  const sectionPages = pages.filter((p) => sameSection(sectionOf(p), section));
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

  // Moves the page over beside the open notebook (CSS in globals.css). An
  // attribute on <html>, not a <style> here: Next.js keeps the last page
  // mounted but hidden, and its <style> would override this page's. Effects
  // are cleaned up on hidden pages, so only the visible page sets this.
  useEffect(() => {
    document.documentElement.toggleAttribute("data-notebook-open", open);
    return () => document.documentElement.removeAttribute("data-notebook-open");
  }, [open]);

  function openUp() {
    showNotebook({ open: true });
    setTimeout(() => closeButton.current?.focus({ preventScroll: true }), 0);
  }

  return (
    <>
      {!open && (
        <button
          ref={openButton}
          type="button"
          aria-label="Open your field notebook"
          title="Field notebook"
          onClick={openUp}
          className="fixed bottom-5 right-5 z-40 rounded-full border-2 border-amber-950/30 bg-[#8a5a2b] p-3 text-white shadow-lg hover:bg-[#74491f] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-emerald-900"
        >
          <NotebookMark />
        </button>
      )}
      {/* Wider on big screens, so a line of code fits on one line more often. */}
      <div className="pointer-events-none fixed inset-y-0 right-0 z-50 w-full overflow-hidden sm:w-[50vw] lg:w-[29rem] xl:w-[36rem]">
      {/* Always here, so it can slide away as well as in. */}
      <aside
        aria-label="Field notebook"
        inert={!open}
        onKeyDown={(e) => e.key === "Escape" && close()}
        className={`pointer-events-auto flex h-full w-full flex-col py-3 pl-2 pr-0 text-stone-900 transition-transform duration-300 ease-out motion-reduce:transition-none ${
          open ? "translate-x-0" : "translate-x-full"
        } ${COVER}`}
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
          <button ref={closeButton} type="button" onClick={close} className="mb-1 rounded px-2 py-1 text-sm font-medium text-white underline hover:bg-white/15">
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
                    onExport={(tabOnly) => download(notebookFileName(), notebookMarkdown(pages, tabs, tabOnly ? section : undefined))}
                    anyPages={pages.length > 0}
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
      </div>
    </>
  );
}

function Contents({
  heading,
  subheading,
  pages,
  goToPage,
  onNew,
  onExport,
  anyPages,
}: {
  heading: string;
  subheading: string;
  pages: NotebookPage[];
  goToPage: (id: string) => void;
  onNew: () => void;
  onExport: (tabOnly: boolean) => void;
  anyPages: boolean;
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
              <span className="block text-xs text-stone-600">{p.stamp.step ?? "General"}</span>
            </button>
          </li>
        ))}
      </ul>
      {pages.length === 0 && <p className="text-stone-600">Nothing written here yet.</p>}
      <button type="button" onClick={onNew} className="mt-4 rounded-lg bg-emerald-700 px-4 py-2 font-medium text-white hover:bg-emerald-800">
        New page
      </button>
      {anyPages && (
        <p className="mt-6 flex flex-wrap gap-x-4 gap-y-1 text-sm text-emerald-900">
          <span className="text-stone-600">Download as Markdown:</span>
          {pages.length > 0 && (
            <button type="button" onClick={() => onExport(true)} className="underline">
              This tab
            </button>
          )}
          <button type="button" onClick={() => onExport(false)} className="underline">
            Whole notebook
          </button>
        </p>
      )}
    </div>
  );
}

/** Save text as a file through the browser's download. */
function download(fileName: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/markdown;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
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
      {page.question && <p className="mt-3 px-1 font-medium">{page.question}</p>}
        <textarea
          aria-label={page.question ?? "Notes"}
          autoFocus={Boolean(page.question && !page.text)}
          value={page.text}
          onChange={(e) => editPage(page.id, { text: e.target.value })}
          placeholder="Your notes"
          spellCheck={false}
          className={`${WRITE} mt-3 min-h-[24rem]`}
          style={RULED}
        />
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
