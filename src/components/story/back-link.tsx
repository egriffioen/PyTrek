import Link from "next/link";

/**
 * "← Where you came from", top left of a page's header: one step back up the
 * trail (lesson → expedition → Pythonia Map).
 * `tone="light"` is for pages on sand instead of the green header.
 */
export function BackLink({ href, children, tone = "forest" }: { href: string; children: React.ReactNode; tone?: "forest" | "light" }) {
  const color = tone === "light" ? "text-emerald-800 dark:text-emerald-300" : "text-emerald-200 hover:text-white";
  return (
    <Link href={href} className={`group inline-flex items-center gap-1.5 text-sm font-medium ${color}`}>
      <svg viewBox="0 0 16 16" aria-hidden className="h-4 w-4 flex-none transition-transform group-hover:-translate-x-0.5 motion-reduce:transition-none">
        <path d="M13 8H3.5M7.5 3.5 3 8l4.5 4.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className="group-hover:underline">{children}</span>
    </Link>
  );
}
