"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import type { NoteStamp } from "@/lib/notebook";
import { RULED } from "./spiral";

/** Writing straight onto the ruled paper. */
export const WRITE =
  "block w-full resize-y rounded-sm border-0 px-1 font-mono text-sm text-stone-900 placeholder:text-stone-500 focus:outline-2 focus:outline-offset-2 focus:outline-emerald-700";

/**
 * Students can paste into the notebook but not copy, cut, or drag out of it, so
 * code from their notes gets typed again. (Not a security wall, just a nudge.)
 */
export function NoCopyOut({ children }: { children: ReactNode }) {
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

/** Rubber stamp: where the student was working when they started the page. */
export function Stamp({ stamp, createdAt }: { stamp: NoteStamp; createdAt: string }) {
  return (
    <div className="rotate-[-0.6deg] rounded border-2 border-emerald-800/60 px-3 py-1.5 text-xs leading-relaxed text-emerald-900">
      <p className="font-semibold">{stamp.expedition}</p>
      {stamp.lesson && (
        <p>
          Lesson {stamp.lessonNumber}: {stamp.lesson}
        </p>
      )}
      {stamp.step && <p>{stamp.step}</p>}
      <p>{new Date(createdAt).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}</p>
    </div>
  );
}

/** The write-up's prompts, each with ruled lines to answer on. */
export function Answers({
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
            className={`${WRITE} mt-1 min-h-28`}
            style={RULED}
          />
        </li>
      ))}
    </ol>
  );
}
