"use client";

import { NotebookMark } from "@/components/notebook/spiral";
import { MilestoneMark } from "@/components/story/marks";

export type ProgressStep = { id: string; title: string; milestone: boolean; done: boolean };

/**
 * The lesson's trail: one segment per activity (Checkpoints, then the
 * Milestone logo at the end). Click a segment to jump to that activity. The
 * notebook after the Milestone opens the optional write-up.
 */
export function ProgressBar({
  steps,
  current,
  onSelect,
  writeUp,
}: {
  steps: ProgressStep[];
  current: number;
  onSelect: (index: number) => void;
  writeUp?: { current: boolean; onSelect: () => void };
}) {
  const doneCount = steps.filter((s) => s.done).length;
  return (
    <nav aria-label="Lesson progress">
      <div className="flex items-center justify-between text-sm">
        <span className="font-semibold">
          {doneCount} of {steps.length} done
        </span>
        <span className="text-neutral-600 dark:text-neutral-400">
          {doneCount === steps.length ? "Lesson complete!" : `${steps.length - doneCount} to go`}
        </span>
      </div>
      <div className="mt-2 flex items-center gap-2">
      <ol className="flex flex-1 items-center gap-1.5">
        {steps.map((step, i) => {
          const isCurrent = i === current && !writeUp?.current;
          const color = step.done
            ? "bg-emerald-600 border-emerald-600"
            : "bg-stone-200 border-stone-300 dark:bg-neutral-800 dark:border-neutral-700";
          return (
            <li key={step.id} className={step.milestone ? "flex-[1.6]" : "flex-1"}>
              <button
                type="button"
                onClick={() => onSelect(i)}
                aria-current={isCurrent ? "step" : undefined}
                aria-label={`${step.milestone ? "Milestone" : `Checkpoint ${i + 1}`}: ${step.title}${step.done ? " (done)" : ""}`}
                title={step.title}
                className={`flex h-3 w-full items-center rounded-full border ${color} ${
                  isCurrent ? "ring-2 ring-emerald-700 ring-offset-2 ring-offset-sand dark:ring-emerald-400 dark:ring-offset-stone-950" : ""
                }`}
              />
            </li>
          );
        })}
      </ol>
      {/* The Milestone logo marks the end of the trail, just past the last segment. */}
      {steps.some((s) => s.milestone) && (
        <span aria-hidden className="flex-none text-amber-800 dark:text-amber-300">
          <MilestoneMark className="h-9 w-9" />
        </span>
      )}
      {writeUp && (
        <button
          type="button"
          onClick={writeUp.onSelect}
          aria-current={writeUp.current ? "step" : undefined}
          aria-label="Write up your notebook"
          title="Write up your notebook"
          className={`flex-none rounded-lg border-2 border-[#8a5a2b] p-1.5 ${
            writeUp.current ? "bg-[#8a5a2b] text-white" : "bg-paper text-[#74491f] hover:bg-amber-100"
          }`}
        >
          <NotebookMark />
        </button>
      )}
      </div>
    </nav>
  );
}
