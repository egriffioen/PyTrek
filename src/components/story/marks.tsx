/**
 * Small hand-drawn marks used instead of emojis (docs/decisions.md §10).
 * Drawn with round pencil-like strokes; they inherit the text color.
 */

import { MILESTONE_PATHS } from "./milestone-paths";
import { PYTREK_LOGO_PATHS } from "./pytrek-logo-paths";

type MarkProps = { className?: string; title?: string };

function svgProps(title?: string) {
  return title ? { role: "img" as const, "aria-label": title } : { "aria-hidden": true as const };
}

/** The Milestone logo (the user's design, src/app/milstone.svg), in the current text color. */
export function MilestoneMark({ className = "h-5 w-5", title }: MarkProps) {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="currentColor" {...svgProps(title)}>
      {MILESTONE_PATHS.map((d, i) => (
        <path key={i} d={d} />
      ))}
    </svg>
  );
}

/** The PyTrek logo (the user's design, src/app/Ella_pytrek_logo.svg), in the current text color. */
export function PytrekLogo({ className = "h-6 w-6", title }: MarkProps) {
  return (
    <svg viewBox="0 0 320 318" className={className} fill="currentColor" {...svgProps(title)}>
      <g transform="translate(0,318) scale(0.1,-0.1)">
        {PYTREK_LOGO_PATHS.map((d, i) => (
          <path key={i} d={d} />
        ))}
      </g>
    </svg>
  );
}

/** A quick pencil check mark. */
export function CheckMark({ className = "h-4 w-4", title }: MarkProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" {...svgProps(title)}>
      <path d="M4.5 12.8c1.6 1.2 3 2.7 4.3 4.6 2.6-4.9 6-8.6 10.7-11.6" />
    </svg>
  );
}

/** Play triangle for Run buttons. */
export function PlayMark({ className = "h-3.5 w-3.5" }: MarkProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M7 4.8c0-.9 1-1.4 1.7-.9l11 7.2c.7.4.7 1.4 0 1.8l-11 7.2c-.7.5-1.7 0-1.7-.9Z" />
    </svg>
  );
}

/** A five-point star, filled or outlined (for review ratings). */
export function StarMark({ filled, className = "h-4 w-4" }: MarkProps & { filled: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth={1.5} strokeLinejoin="round" aria-hidden>
      <path d="m12 3.2 2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 17l-5.4 2.9 1.1-6.1-4.5-4.2 6.1-.8Z" />
    </svg>
  );
}
