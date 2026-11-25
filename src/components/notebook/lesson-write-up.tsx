"use client";

import { saveAnswer, sameSection, sectionOf, useNotebook, writeUpId, type NoteStamp } from "@/lib/notebook";
import { Answers, NoCopyOut, Stamp } from "./page-parts";
import { COVER, MiddleSpiral, PAPER, RULED, SideSpiral, TAB_COLORS } from "./spiral";

/**
 * The lesson's optional last step: the notebook lying open, with the student's
 * notes from the lesson on the left and its prompts on the right.
 */
export function LessonWriteUp({
  stamp,
  prompts,
  mentor,
  expeditionTab,
  lessonTab,
}: {
  stamp: NoteStamp;
  prompts: string[];
  mentor: string;
  expeditionTab: string;
  lessonTab: string;
}) {
  const pages = useNotebook();
  const saved = pages.find((p) => p.id === writeUpId(stamp));
  const notes = pages.filter((p) => p.kind === "note" && sameSection(sectionOf(p), { expeditionId: stamp.expeditionId, lessonId: stamp.lessonId }));
  return (
    <section aria-labelledby="write-up-title" className="mt-6 text-stone-900">
      <p className="ml-6 inline-block rounded-t-lg px-4 py-1.5 text-sm font-semibold" style={{ background: TAB_COLORS[0] }}>
        {expeditionTab}
        <span className="font-normal"> / {lessonTab}</span>
      </p>
      <div className={`rounded-xl p-3 pb-5 pr-5 ${COVER}`}>
        <div className="relative flex flex-col-reverse gap-0 md:grid md:grid-cols-2">
          <MiddleSpiral className="hidden md:block" />
          <SideSpiral className="md:hidden" />
          <div className={`ml-4 min-w-0 px-5 py-5 pl-9 md:ml-0 md:pl-5 md:pr-12 ${PAPER}`}>
            <h3 className="font-ranger text-2xl text-emerald-900">My notes from this lesson</h3>
            {notes.length === 0 && <p className="mt-3 text-stone-600">No notes yet. You can still write it up.</p>}
            {/* Read-only here, and not selectable, so code gets typed again. */}
            <div className="select-none" onCopy={(e) => e.preventDefault()}>
              {notes.map((p) => (
                <article key={p.id} className="mt-4">
                  <h4 className="break-words font-ranger text-lg leading-tight">{p.title.trim() || "Untitled page"}</h4>
                  <p className="text-xs text-stone-600">{p.stamp.step ?? "General"}</p>
                  {p.kind === "note" && (
                    <p className="mt-1 whitespace-pre-wrap break-words px-1 font-mono text-sm" style={RULED}>
                      {p.text}
                    </p>
                  )}
                </article>
              ))}
            </div>
          </div>
          <div className={`ml-4 min-w-0 px-5 py-5 pl-9 md:ml-0 md:pl-12 ${PAPER}`}>
            <h2 id="write-up-title" className="font-ranger text-2xl text-emerald-900">
              What I learned
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-stone-700">
              {mentor} never leaves a trail without writing down what it taught. It&apos;s optional, but your own words make the best cheat sheet. Your answers save as you type.
            </p>
            {saved && (
              <div className="mt-3">
                <Stamp stamp={saved.stamp} createdAt={saved.createdAt} />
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
          </div>
        </div>
      </div>
    </section>
  );
}
