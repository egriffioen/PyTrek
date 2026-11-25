"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  addPage,
  deletePage,
  editPage,
  saveAnswer,
  showNotebook,
  useNotebook,
  useNotebookView,
  writeUpId,
  type NotebookPage,
  type NoteStamp,
} from "@/lib/notebook";

/** Ruled notebook paper; the line height matches the ruling. */
const RULED = {
  backgroundColor: "#fffdf6",
  backgroundImage: "repeating-linear-gradient(transparent 0 27px, #d9e2d0 27px 28px)",
  backgroundAttachment: "local",
  lineHeight: "28px",
} as const;

const INPUT = "w-full rounded border border-stone-300 px-3 text-stone-900 placeholder:text-stone-500 focus:border-emerald-700 focus:outline-2 focus:outline-emerald-700";

/**
 * Students can paste into the notebook but not copy, cut, or drag out of it, so
 * code from their notes gets typed again. (Not a security wall, just a nudge.)
 */
function NoCopyOut({ children }: { children: ReactNode }) {
  const [blocked, setBlocked] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);
  function block(e: { preventDefault: () => void }) {
    e.preventDefault();
    setBlocked(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setBlocked(false), 5000);
  }
  return (
    <div onCopy={block} onCut={block} onDragStart={block}>
      {children}
      <p role="status" className={blocked ? "mt-2 rounded bg-amber-100 px-3 py-2 text-sm text-amber-950" : "sr-only"}>
        {blocked && "Notes stay in the notebook. Type the code yourself, and it'll stick better."}
      </p>
    </div>
  );
}

function Stamp({ stamp, createdAt }: { stamp: NoteStamp; createdAt: string }) {
  return (
    <div className="rounded border-2 border-dashed border-emerald-800/50 px-3 py-2 text-xs leading-relaxed text-emerald-950">
      <p>{stamp.expedition}</p>
      {stamp.lesson && (
        <p>
          Lesson {stamp.lessonNumber}: {stamp.lesson}
        </p>
      )}
      {stamp.step && <p>{stamp.step}</p>}
      <p className="text-stone-600">{new Date(createdAt).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}</p>
    </div>
  );
}

function NotebookMark() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M7 3.500h11.500v17H7Z M4.500 7H9 M4.500 12H9 M4.500 17H9 M12 8h3.500 M12 11.500h3.500" />
    </svg>
  );
}

/** The slide-out field notebook and the button that opens it. */
export function FieldNotebook({ stamp }: { stamp: NoteStamp }) {
  const pages = useNotebook();
  const { open, pageId } = useNotebookView();
  const page = pages.find((p) => p.id === pageId) ?? null;
  const openButton = useRef<HTMLButtonElement>(null);

  function close() {
    showNotebook({ open: false });
    // The button is hidden while the panel is open; focus it once it's back.
    setTimeout(() => openButton.current?.focus(), 0);
  }

  return (
    <>
      {!open && (
        <button
          ref={openButton}
          type="button"
          onClick={() => showNotebook({ open: true })}
          className="fixed bottom-5 right-5 z-40 flex items-center gap-2 rounded-full border-2 border-amber-950/30 bg-[#8a5a2b] px-4 py-2.5 font-medium text-white shadow-lg hover:bg-[#74491f] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-emerald-900"
        >
          <NotebookMark /> Field notebook
        </button>
      )}
      {open && (
        <>
          {/* On wide screens the page moves over, so nothing is covered. */}
          <style>{`@media (min-width: 64rem) { body { padding-right: 25rem } }`}</style>
          <aside
            aria-label="Field notebook"
            onKeyDown={(e) => e.key === "Escape" && close()}
            className="fixed inset-y-0 right-0 z-50 flex w-full flex-col border-l-8 border-[#8a5a2b] bg-[#f4ecd8] text-stone-900 shadow-2xl sm:w-[25rem]"
          >
            <header className="flex items-center justify-between gap-3 bg-[#8a5a2b] py-3 pl-3 pr-4 text-white">
              <h2 className="flex items-center gap-2 font-ranger text-2xl">
                <NotebookMark /> Field notebook
              </h2>
              <button type="button" autoFocus onClick={close} className="rounded px-2 py-1 font-medium underline hover:bg-white/15">
                Close
              </button>
            </header>
            <div className="flex-1 overflow-y-auto p-4">
              {page ? <PageEditor key={page.id} page={page} /> : <Contents pages={pages} stamp={stamp} />}
            </div>
          </aside>
        </>
      )}
    </>
  );
}

function NewPageButton({ stamp }: { stamp: NoteStamp }) {
  return (
    <button
      type="button"
      onClick={() => showNotebook({ open: true, pageId: addPage(stamp) })}
      className="rounded-lg bg-emerald-700 px-4 py-2 font-medium text-white hover:bg-emerald-800"
    >
      New page
    </button>
  );
}

function Contents({ pages, stamp }: { pages: NotebookPage[]; stamp: NoteStamp }) {
  const groups = new Map<string, { label: string; order: number; pages: NotebookPage[] }>();
  for (const p of pages) {
    const s = p.stamp;
    const key = `${s.expeditionId}/${s.lessonId ?? ""}`;
    const label = s.lesson ? `Lesson ${s.lessonNumber}: ${s.lesson}` : s.expedition;
    const group = groups.get(key) ?? { label, order: s.lessonNumber ?? 0, pages: [] };
    group.pages.push(p);
    groups.set(key, group);
  }
  return (
    <div>
      <NewPageButton stamp={stamp} />
      {pages.length === 0 && <p className="mt-4 text-stone-700">Your notebook is empty. Start a page to write down anything you want to remember.</p>}
      {[...groups]
        .sort(([, a], [, b]) => a.order - b.order)
        .map(([key, group]) => (
          <section key={key} className="mt-5">
            <h3 className="text-sm font-semibold text-emerald-900">{group.label}</h3>
            <ul className="mt-1.5 space-y-2">
              {[...group.pages]
                .sort((a, b) => Number(a.kind === "note") - Number(b.kind === "note"))
                .map((p) => (
                  <li key={p.id}>
                    <button
                      type="button"
                      onClick={() => showNotebook({ pageId: p.id })}
                      className={`block w-full rounded border px-3 py-2 text-left shadow-sm hover:border-emerald-700 ${
                        p.kind === "writeup" ? "border-amber-400 bg-amber-100" : "border-stone-300 bg-[#fffdf6]"
                      }`}
                    >
                      <span className="block break-words font-ranger text-lg leading-tight">{p.title.trim() || "Untitled page"}</span>
                      <span className="mt-0.5 block text-xs text-stone-600">{p.kind === "writeup" ? "Lesson write-up" : (p.stamp.step ?? "Ranger station")}</span>
                    </button>
                  </li>
                ))}
            </ul>
          </section>
        ))}
    </div>
  );
}

function PageEditor({ page }: { page: NotebookPage }) {
  const [confirming, setConfirming] = useState(false);
  return (
    <NoCopyOut>
      <button type="button" onClick={() => showNotebook({ pageId: null })} className="text-sm text-emerald-900 underline hover:text-emerald-700">
        All pages
      </button>
      <input
        aria-label="Page title"
        autoFocus={!page.title}
        value={page.title}
        onChange={(e) => editPage(page.id, { title: e.target.value })}
        placeholder="Page title"
        className={`${INPUT} mt-3 bg-[#fffdf6] py-2 font-ranger text-xl`}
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
          className={`${INPUT} mt-3 block min-h-[24rem] resize-y font-mono text-sm`}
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
      <div className="mt-4 flex items-center justify-end gap-3 text-sm">
        {confirming ? (
          <>
            <span>Delete this page for good?</span>
            <button type="button" onClick={() => setConfirming(false)} className="underline">
              Keep it
            </button>
            <button
              type="button"
              onClick={() => {
                showNotebook({ pageId: null });
                deletePage(page.id);
              }}
              className="rounded bg-red-800 px-3 py-1 font-medium text-white hover:bg-red-900"
            >
              Delete
            </button>
          </>
        ) : (
          <button type="button" onClick={() => setConfirming(true)} className="text-stone-600 underline hover:text-red-800">
            Delete page
          </button>
        )}
      </div>
    </NoCopyOut>
  );
}

function Answers({
  idPrefix,
  prompts,
  answers,
  onChange,
}: {
  idPrefix: string;
  prompts: string[];
  answers: string[];
  onChange: (index: number, text: string) => void;
}) {
  return (
    <ol className="mt-4 space-y-4">
      {prompts.map((prompt, i) => (
        <li key={i}>
          <label htmlFor={`${idPrefix}-answer-${i}`} className="block font-medium text-stone-900">
            {prompt}
          </label>
          <textarea
            id={`${idPrefix}-answer-${i}`}
            value={answers[i] ?? ""}
            onChange={(e) => onChange(i, e.target.value)}
            spellCheck={false}
            className={`${INPUT} mt-1.5 block min-h-28 resize-y font-mono text-sm`}
            style={RULED}
          />
        </li>
      ))}
    </ol>
  );
}

/** The optional end-of-lesson page: the lesson's own prompts, beside the student's earlier notes. */
export function LessonWriteUp({ stamp, prompts, mentor }: { stamp: NoteStamp; prompts: string[]; mentor: string }) {
  const pages = useNotebook();
  const saved = pages.find((p) => p.id === writeUpId(stamp));
  const notes = pages.filter((p) => p.kind === "note" && p.stamp.expeditionId === stamp.expeditionId && p.stamp.lessonId === stamp.lessonId);
  return (
    <section aria-labelledby="write-up-title" className="mx-auto max-w-2xl rounded-md border-l-8 border-[#8a5a2b] bg-[#f4ecd8] p-5 text-stone-900 shadow-md sm:p-6">
      <h2 id="write-up-title" className="font-ranger text-2xl text-emerald-900">
        Write it up in your field notebook
      </h2>
      <p className="mt-1 leading-relaxed">
        {mentor} never leaves a trail without writing down what it taught. It&apos;s optional, but your own words make the best cheat sheet. Your answers save as you type.
      </p>
      {notes.length > 0 && (
        <div className="mt-3 text-sm">
          <p className="font-semibold">Your notes from this lesson</p>
          <ul className="mt-1 flex flex-wrap gap-2">
            {notes.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => showNotebook({ open: true, pageId: p.id })}
                  className="rounded border border-stone-300 bg-[#fffdf6] px-2.5 py-1 hover:border-emerald-700"
                >
                  {p.title.trim() || "Untitled page"}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      <NoCopyOut>
        <Answers
          idPrefix="lesson"
          prompts={prompts}
          answers={saved?.kind === "writeup" ? saved.answers.map((a) => a.text) : []}
          onChange={(i, text) => saveAnswer(stamp, prompts, i, text)}
        />
      </NoCopyOut>
    </section>
  );
}
