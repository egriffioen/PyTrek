/** The field notebook's drawn parts: pencil, spiral binding, cover, and paper. */

export function NotebookMark({ className = "h-6 w-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M7 3.500h11.500v17H7Z M4.500 7H9 M4.500 12H9 M4.500 17H9 M12 8h3.500 M12 11.500h3.500" />
    </svg>
  );
}

/** The write-up step. */
export function PencilMark({ className = "h-6 w-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M4 20l1-4.5L16 4.5l3.5 3.5L8.500 19Z M13.500 7l3.500 3.500" />
    </svg>
  );
}

const wire = (body: string, width: number) =>
  `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${width}' height='28'>${body}</svg>`)}")`;
const loop = (d: string) =>
  `<g fill='none' stroke-linecap='round'><path d='${d}' stroke='#3f3f46' stroke-width='5'/><path d='${d}' stroke='#a1a1aa' stroke-width='3'/><path d='${d}' stroke='#f4f4f5' stroke-width='1'/></g>`;
const hole = (x: number) => `<circle cx='${x}' cy='14' r='4.500' fill='#4a3826'/>`;

const SIDE = wire(hole(33) + loop("M33 14 C30 3 8 2 5 11 C4 15 8 17 12 17"), 44);
const MIDDLE = wire(hole(11) + hole(53) + loop("M11 14 C16 3 48 3 53 14"), 64);

/** Wire along a page's left edge. Goes inside a relative box whose paper starts about 16px in. */
export function SideSpiral({ className = "" }: { className?: string }) {
  return <div aria-hidden className={`pointer-events-none absolute inset-y-3 left-0 z-10 w-11 ${className}`} style={{ backgroundImage: SIDE, backgroundRepeat: "repeat-y" }} />;
}

/** Wire between two facing pages. */
export function MiddleSpiral({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={`pointer-events-none absolute inset-y-3 left-1/2 z-10 w-16 -translate-x-1/2 ${className}`}
      style={{ backgroundImage: MIDDLE, backgroundRepeat: "repeat-y" }}
    />
  );
}

/** Ruled lines that scroll with the text; the line height matches the ruling. */
export const RULED = {
  backgroundColor: "transparent",
  backgroundImage: "repeating-linear-gradient(transparent 0 27px, #c9d8e2 27px 28px)",
  backgroundAttachment: "local",
  lineHeight: "28px",
} as const;

export const COVER = "bg-[#6d4522] shadow-[inset_0_0_30px_rgba(30,15,0,0.45)]";
export const PAPER = "bg-[#fffdf3] text-stone-900 shadow-[3px_3px_0_#f1e9d2,4px_4px_0_#c9bd9b,7px_7px_0_#f1e9d2,8px_8px_0_#b5a780]";
export const TAB_COLORS = ["#cfe0b8", "#f4d58d", "#f0b9a0", "#b8d8d8", "#d9c5e3", "#f3e2a9", "#b9cfe8", "#e6c3c3", "#c8dcc0"];
