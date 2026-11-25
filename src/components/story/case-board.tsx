"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import { ClueCard } from "./story-pieces";

/**
 * The detective's cork board: clues are pinned left to right in the order the
 * student finds them, joined by red string, ending at "Who did it?". Click a
 * card to read the whole clue. Positions are percentages of the board, so the
 * cards and the string (an SVG stretched over the board) always line up.
 */

export type BoardClue = { id: string; lessonTitle: string; title: string; html: string };

type Point = { x: number; y: number };

const WIDE = "(min-width: 768px)";
function subscribeWide(onChange: () => void) {
  const query = window.matchMedia(WIDE);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

const CORK = `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' width='240' height='240'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.75' numOctaves='3' seed='4' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0.32  0 0 0 0 0.18  0 0 0 0 0.07  0 0 0 1.1 -0.45'/></filter><rect width='240' height='240' filter='url(#n)'/></svg>`,
)}")`;

const TILT = [-2.2, 1.6, -1.1, 2.4, 1.8, -1.9, 1.2, -2.6];
const NUDGE = [0, 2.4, 0.6, 2.8, 1.8, -0.4, 2.2, 0.4]; // percent down, so the cards aren't in ruler-straight rows
const PAPER = ["#fffdf6", "#fdf3b4", "#fffdf6", "#f4f1e6", "#fdf3b4", "#ffffff", "#f4f1e6", "#fffdf6"];

/** Pencil sketches, one per lesson (48 x 32). */
const SKETCHES: Record<string, string> = {
  http: "M12 4h16l8 8v16H12Z M28 4v8h8 M17 24l5-5m0 5-5-5 M27 24l5-5m0 5-5-5",
  html: "M6 8h36v16H6Z M12 8v6 M18 8v9 M24 8v6 M30 8v9 M36 8v6 M14 21h20",
  urls: "M24 3v27 M24 6h14l5 4-5 4H24 M24 16H10l-5 4 5 4h14 M19 30h10",
  robots: "M14 10h20v14H14Z M24 10V5 M22 4h4 M19 16h1 M28 16h1 M19 20h10 M14 16h-4v5 M34 16h4v5 M18 24v5 M30 24v5",
  crawling: "M24 6a3 3 0 1 0 .1 0 M9 23a3 3 0 1 0 .1 0 M24 23a3 3 0 1 0 .1 0 M39 23a3 3 0 1 0 .1 0 M22 12 11 22 M24 12v11 M26 12l11 10",
  images: "M6 4h36v24H6Z M6 24l10-11 8 8 6-6 12 11 M34 9a2.500 2.500 0 1 0 .1 0",
  charts: "M7 4v24h35 M10 24l8-3 5 2 6-11 5 5 7-12 M38 5h4v4",
  regex: "M19 5a9 9 0 1 0 .1 0 M26 21l12 8 M15 14c2-4 3 4 5 0s3 3 4 0",
};

function Sketch({ id }: { id: string }) {
  if (!SKETCHES[id]) return null;
  return (
    <svg viewBox="0 0 48 32" className="mx-auto h-9 w-14 text-stone-600" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={SKETCHES[id]} />
    </svg>
  );
}

function Pin() {
  return (
    <span
      aria-hidden
      className="absolute left-1/2 top-0 z-20 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full shadow-[1px_3px_3px_rgba(0,0,0,0.45)]"
      style={{ background: "radial-gradient(circle at 35% 30%, #ff9b8f 0 12%, #c81e1e 45%, #7f1010 100%)" }}
    />
  );
}

/** A slightly sagging string between two pins. */
function stringPath(a: Point, b: Point) {
  return `M ${a.x} ${a.y} Q ${(a.x + b.x) / 2} ${Math.max(a.y, b.y) + 2.2} ${b.x} ${b.y}`;
}

function Strings({ paths, className }: { paths: string[]; className: string }) {
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" className={`pointer-events-none absolute inset-0 h-full w-full ${className}`} fill="none" strokeLinecap="round" aria-hidden>
      {paths.map((d, i) => (
        <g key={i}>
          <path d={d} stroke="#000" strokeOpacity={0.28} strokeWidth={3} vectorEffect="non-scaling-stroke" style={{ transform: "translate(0.15px, 0.5px)" }} />
          <path d={d} stroke="#b91c1c" strokeWidth={2.2} vectorEffect="non-scaling-stroke" />
        </g>
      ))}
    </svg>
  );
}

export function CaseBoard({
  clues,
  total,
  culprit,
  deduction,
}: {
  /** Clues found so far, in the order they were found. */
  clues: BoardClue[];
  total: number;
  culprit: string;
  /** HTML shown when the case is solved. */
  deduction: string | null;
}) {
  const wide = useSyncExternalStore(subscribeWide, () => window.matchMedia(WIDE).matches, () => true);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState<{ label: string; title: string; html: string } | null>(null);

  const cols = wide ? 4 : 2;
  const rows = Math.ceil(total / cols);
  const solved = total > 0 && clues.length === total;
  const rowHeight = wide ? 225 : 205;
  const height = rowHeight * rows + 215; // the last row holds only the verdict card
  const pct = (px: number) => (100 * px) / height;

  const spots: Point[] = Array.from({ length: total }, (_, i) => ({
    x: (100 * ((i % cols) + 0.5)) / cols,
    y: pct(34 + Math.floor(i / cols) * rowHeight) + NUDGE[i % NUDGE.length] * (wide ? 1 : 0.4),
  }));
  const verdict: Point = { x: 50, y: pct(34 + rows * rowHeight) };

  // Strings along a row lie over the cards; ones that drop to the next row run
  // behind the cards, so they never cover the writing.
  const over: string[] = [];
  const under: string[] = [];
  for (let i = 1; i < clues.length; i++) (i % cols ? over : under).push(stringPath(spots[i - 1], spots[i]));
  if (solved) under.push(stringPath(spots[total - 1], verdict));

  function show(item: { label: string; title: string; html: string }) {
    setOpen(item);
    dialogRef.current?.showModal();
  }

  const at = (p: Point) => ({ left: `${p.x}%`, top: `${p.y}%` });

  return (
    <section id="case-board" aria-labelledby="case-board-title" className="mt-12 scroll-mt-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="case-board-title" className="font-ranger text-3xl text-emerald-900 dark:text-emerald-300">
          Case board
        </h2>
        <p className="text-sm text-neutral-600 dark:text-neutral-400">
          {solved
            ? "Every clue found. Read what they add up to."
            : clues.length
              ? `${clues.length} of ${total} clues found. Select a card to read it.`
              : "Finish a lesson's Milestone to pin its clue here."}
        </p>
      </div>

      <div className="mt-3 rounded-md p-3 shadow-lg" style={{ background: "linear-gradient(135deg, #7a4a22, #5b3515 45%, #81512a)" }}>
        <div
          className="relative overflow-hidden rounded-sm shadow-[inset_0_0_26px_rgba(40,20,5,0.55)]"
          style={{ height, backgroundColor: "#c9975b", backgroundImage: CORK }}
        >
          <Strings paths={under} className="z-0" />
          <ol>
            {spots.map((spot, i) => {
              const clue = clues[i];
              return (
                <li key={i} className="absolute z-10 w-[44%] max-w-[12.5rem] -translate-x-1/2 md:w-[21%]" style={at(spot)}>
                  {clue ? (
                    <>
                      <button
                        type="button"
                        onClick={() => show({ label: `Clue ${i + 1}, from ${clue.lessonTitle}`, title: clue.title, html: clue.html })}
                        className="block min-h-36 w-full origin-top px-2.5 pb-3 pt-4 text-center shadow-[2px_5px_8px_rgba(40,20,5,0.45)] transition-transform hover:scale-[1.03] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-emerald-900"
                        style={{ transform: `rotate(${TILT[i % TILT.length]}deg)`, background: PAPER[i % PAPER.length] }}
                      >
                        <Sketch id={clue.id} />
                        <span className="mt-1.5 block font-ranger text-base leading-tight text-stone-900 sm:text-lg">{clue.title}</span>
                        <span className="mt-1.5 block text-[0.65rem] font-semibold uppercase tracking-wider text-red-800">Clue {i + 1}</span>
                      </button>
                      <Pin />
                    </>
                  ) : (
                    <div
                      className="flex h-36 items-center justify-center rounded-sm border-2 border-dashed border-amber-950/30 font-ranger text-3xl text-amber-950/35"
                      style={{ transform: `rotate(${TILT[i % TILT.length]}deg)` }}
                    >
                      <span aria-hidden>?</span>
                      <span className="sr-only">Clue {i + 1}: not found yet</span>
                    </div>
                  )}
                </li>
              );
            })}
          </ol>

          <div className="absolute z-10 w-64 max-w-[80%] -translate-x-1/2" style={at(verdict)}>
            {solved && deduction ? (
              <>
                <button
                  type="button"
                  onClick={() => show({ label: "Case solved", title: "What the clues add up to", html: deduction })}
                  className="block w-full rotate-[0.8deg] border-4 border-double border-red-800 bg-[#fffdf6] px-4 pb-4 pt-5 text-center shadow-[2px_5px_8px_rgba(40,20,5,0.45)] transition-transform hover:scale-[1.03] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-emerald-900"
                >
                  <span className="block text-xs font-bold uppercase tracking-[0.2em] text-red-800">Case solved</span>
                  <span className="mt-1 block font-ranger text-2xl leading-tight text-stone-900">Who is behind {culprit}</span>
                  <span className="mt-2 block text-sm text-stone-700 underline">Read the full story</span>
                </button>
                <Pin />
              </>
            ) : (
              <div className="rotate-[-0.8deg] bg-[#efe6cf] px-4 pb-4 pt-5 text-center shadow-[2px_5px_8px_rgba(40,20,5,0.35)]">
                <p className="font-ranger text-2xl leading-tight text-stone-800">Who is behind {culprit}?</p>
                <p className="mt-1 text-sm text-stone-600">
                  {total - clues.length} {total - clues.length === 1 ? "clue" : "clues"} to go
                </p>
                <Pin />
              </div>
            )}
          </div>
          <Strings paths={over} className="z-20" />
        </div>
      </div>

      <dialog
        ref={dialogRef}
        aria-label={open?.title ?? "Clue"}
        onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
        className="m-auto w-[min(34rem,92vw)] bg-transparent p-0 backdrop:bg-black/50"
      >
        {open && (
          <div>
            <ClueCard label={open.label} title={open.title} html={open.html} />
            <div className="mt-3 text-right">
              <button type="button" onClick={() => dialogRef.current?.close()} className="rounded-lg bg-emerald-700 px-5 py-2 font-medium text-white hover:bg-emerald-800">
                Back to the board
              </button>
            </div>
          </div>
        )}
      </dialog>
    </section>
  );
}
