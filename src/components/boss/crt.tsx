"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";

/**
 * SCOUT-7's computer, where the summit starts: a chunky beige CRT monitor with
 * a curved dark screen, faint scanlines, a power light, and a stand. The screen
 * is one fixed size, like a real monitor; the fight itself runs full-screen
 * after "Shut it down" zooms into it. On phones the case shrinks to a thin
 * border and the stand is hidden.
 */
export function Crt({ zooming, children }: { /** Zooming into the screen, on the way to the full terminal. */ zooming: boolean; children: ReactNode }) {
  return (
    <div className={`crt mx-auto w-full max-w-3xl ${zooming ? "crt-zoom" : ""}`}>
      <div className="rounded-[1.25rem] border-2 border-[#a8a195] bg-[#d6d0c4] p-2 shadow-[inset_0_-6px_0_rgba(0,0,0,0.08),0_12px_28px_rgba(60,40,10,0.2)] sm:rounded-[2rem] sm:p-5">
        <div className="relative h-[24rem] overflow-hidden rounded-[0.9rem] border-4 border-[#57534e] bg-neutral-950 sm:h-[26rem] sm:rounded-[1.4rem]">
          <div className="relative flex h-full flex-col px-4 py-5 font-agent text-lime-300 sm:px-7 sm:py-6">{children}</div>
          {/* Scanlines and a dark edge, like curved glass. Purely decoration. */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "repeating-linear-gradient(0deg, rgba(255,255,255,0.035) 0 1px, transparent 1px 3px), radial-gradient(ellipse at center, transparent 60%, rgba(0,0,0,0.45) 100%)",
            }}
          />
        </div>
        <div className="mt-2 flex items-center justify-between px-2 font-sans text-[11px] font-semibold tracking-[0.25em] text-stone-600 sm:mt-3 sm:px-3">
          <span>TRAILTALK</span>
          <span className="flex items-center gap-2 tracking-normal">
            <span className="h-2 w-2 rounded-full bg-lime-500 shadow-[0_0_6px_#84cc16]" />
            PWR
          </span>
        </div>
      </div>
      <div aria-hidden className="mx-auto hidden h-5 w-40 bg-[#c4bdb0] [clip-path:polygon(18%_0,82%_0,100%_100%,0_100%)] sm:block" />
      <div aria-hidden className="mx-auto hidden h-2 w-64 rounded bg-[#a8a195] sm:block" />
    </div>
  );
}

const TYPE_MS = 32;
/** Pause after each line, counted in characters' worth of time. */
const LINE_PAUSE = 14;

/**
 * SCOUT-7 talking on the monitor, typed out a line at a time, then the button
 * into the fight. Skip shows it all; so does a reduced-motion setting. Screen
 * readers get the whole text at once.
 */
export function Greeting({
  agent,
  lines,
  action,
  onDone,
  connection = true,
  focusAction = true,
  after,
  instant = false,
  autoAdvanceMs,
}: {
  agent: string;
  lines: string[];
  /** The button's label. */
  action: string;
  onDone: () => void;
  /** Start with the "connection from" log line (on the monitor). */
  connection?: boolean;
  /** Give the button focus when it appears. */
  focusAction?: boolean;
  /** Shown under the button once the typing is done. */
  after?: ReactNode;
  /** Show every line at once, with no typing. */
  instant?: boolean;
  /** No button: call onDone this long after the last line is typed. */
  autoAdvanceMs?: number;
}) {
  // Where each line starts on the typing clock, and when the last one ends.
  const starts = useMemo(() => lines.map((_, i) => lines.slice(0, i).reduce((sum, l) => sum + l.length + LINE_PAUSE, 0)), [lines]);
  const total = starts.length ? starts[starts.length - 1] + lines[lines.length - 1].length : 0;
  // Only rendered in the browser (after the page loads), so matchMedia is there.
  const [typed, setTyped] = useState(() => (instant || window.matchMedia("(prefers-reduced-motion: reduce)").matches ? total : 0));
  const [time] = useState(() => new Date().toLocaleTimeString("en-GB", { hour12: false }));
  const finished = typed >= total;

  useEffect(() => {
    if (finished) return;
    const timer = setInterval(() => setTyped((t) => Math.min(total, t + 1)), TYPE_MS);
    return () => clearInterval(timer);
  }, [finished, total]);

  const doneRef = useRef(onDone);
  useEffect(() => {
    doneRef.current = onDone;
  });
  useEffect(() => {
    if (!finished || autoAdvanceMs === undefined) return;
    const timer = setTimeout(() => doneRef.current(), autoAdvanceMs);
    return () => clearTimeout(timer);
  }, [finished, autoAdvanceMs]);

  // How much of each line shows so far.
  const shown = lines.map((line, i) => line.slice(0, Math.max(0, typed - starts[i])));
  const current = shown.findIndex((part, i) => part.length < lines[i].length);

  return (
    <div className={`relative mt-3 min-h-0 flex-1 ${connection ? "overflow-hidden" : "pb-8"}`}>
      <p className="sr-only">{lines.map((l) => `${agent}> ${l}`).join(" ")}</p>
      <div aria-hidden className="space-y-1.5 text-sm leading-relaxed sm:text-base">
        {connection && <p className="text-neutral-500">[{time}] connection from pythoniatrails.test</p>}
        {shown.map((part, i) =>
          part || i === current ? (
            <p key={i}>
              {agent}&gt; {part}
              {(i === current || (finished && i === lines.length - 1)) && (
                <span className="ml-0.5 inline-block h-[1.05em] w-[0.55em] translate-y-[0.15em] bg-lime-300 motion-safe:animate-pulse" />
              )}
            </p>
          ) : null,
        )}
      </div>
      {/* Right under the last line, drawn like the terminal's own text. */}
      {finished ? (
        autoAdvanceMs !== undefined ? null : (
        <>
        <div className="mt-7 flex justify-center">
          <button
            type="button"
            autoFocus={focusAction}
            onClick={onDone}
            className="border-2 border-lime-300 px-6 py-2 text-base font-bold uppercase tracking-[0.2em] text-lime-300 shadow-[0_0_12px_rgba(190,242,100,0.25)] hover:bg-lime-300 hover:text-neutral-950 focus-visible:bg-lime-300 focus-visible:text-neutral-950 focus-visible:outline-none"
          >
            [ {action} ]
          </button>
        </div>
        {after}
        </>
        )
      ) : (
        <button type="button" onClick={() => setTyped(total)} className="absolute bottom-0 right-0 text-sm text-neutral-500 hover:text-lime-300 focus-visible:text-lime-300 focus-visible:outline-none">
          [ skip ]
        </button>
      )}
    </div>
  );
}
