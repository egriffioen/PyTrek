import Link from "next/link";

/**
 * The signed-in student's name and an Account button, at the top right of
 * every signed-in page's header. `tone="terminal"` matches the boss fight.
 */
export function AccountLink({ name, tone = "forest" }: { name: string; /** "light" = on sand. */ tone?: "forest" | "terminal" | "light" }) {
  const styles = {
    forest: { name: "text-emerald-100", button: "border-emerald-300/60 text-paper hover:bg-emerald-800" },
    terminal: { name: "text-neutral-400", button: "border-lime-400/60 text-lime-300 hover:bg-lime-400/10" },
    light: { name: "text-stone-700 dark:text-neutral-300", button: "border-emerald-700/60 text-emerald-800 hover:bg-emerald-50 dark:text-emerald-300 dark:hover:bg-emerald-950" },
  }[tone];
  return (
    <span className="flex flex-none items-center gap-3 text-sm">
      <span className={`hidden sm:inline ${styles.name}`}>{name}</span>
      <Link href="/account" className={`rounded border px-3 py-1 font-medium ${styles.button}`}>
        Account
      </Link>
    </span>
  );
}
