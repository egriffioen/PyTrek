import { syntaxTree } from "@codemirror/language";
import type { EditorState, Transaction } from "@codemirror/state";

/**
 * Enter for Python, decided from the text of the current line rather than the
 * parsed program: CodeMirror's parser-based indentation goes wrong while code
 * nearby is unfinished (an unclosed bracket, a missing colon), which is most
 * of the time while someone is typing.
 */

const UNIT = "    ";

/** The line's code without strings and comments, so brackets and colons in them don't count. */
function bareCode(text: string): string {
  return text.replace(/("""|''')[\s\S]*?(?:\1|$)|"(?:\\.|[^"\\])*(?:"|$)|'(?:\\.|[^'\\])*(?:'|$)|#.*$/g, (m) => (m[0] === "#" ? "" : "s"));
}

function bracketBalance(code: string): number {
  let n = 0;
  for (const ch of code) {
    if ("([{".includes(ch)) n++;
    else if (")]}".includes(ch)) n--;
  }
  return n;
}

const leading = (text: string) => /^[ \t]*/.exec(text)![0];

/** Indentation for a new line at pos, or null to use CodeMirror's default. */
export function nextIndent(state: EditorState, pos: number): string | null {
  const line = state.doc.lineAt(pos);
  const before = line.text.slice(0, pos - line.from);
  const base = leading(before);
  if (!before.trim()) return before && line.text.trim() === "" ? base : null; // blank line: keep its indentation

  // Between brackets, like (|): let CodeMirror open them onto separate lines.
  if (/[([{]$/.test(before) && /^[)\]}]/.test(line.text.slice(pos - line.from))) return null;
  // Inside a multi-line string, just line up.
  if (/String/.test(syntaxTree(state).resolveInner(line.from, 1).name) && line.from > 0 && !/["']/.test(before)) return base;

  const code = bareCode(before);
  let balance = bracketBalance(code);
  if (balance > 0) return base + UNIT;

  // Closing brackets opened above: go back to the line that opened them.
  let indent = base;
  for (let n = line.number - 1; balance < 0 && n >= 1; n--) {
    const text = state.doc.line(n).text;
    balance += bracketBalance(bareCode(text));
    if (balance >= 0) indent = leading(text);
  }
  return /:\s*$/.test(code) ? indent + UNIT : indent;
}

/** Enter key command: a new line, indented to match. */
export function pythonEnter({ state, dispatch }: { state: EditorState; dispatch: (tr: Transaction) => void }): boolean {
  const sel = state.selection.main;
  if (state.selection.ranges.length > 1 || !sel.empty || state.readOnly) return false;
  const indent = nextIndent(state, sel.head);
  if (indent === null) return false;
  const line = state.doc.lineAt(sel.head);
  const spaces = /^[ \t]*/.exec(line.text.slice(sel.head - line.from))![0].length; // don't carry stray spaces down
  dispatch(
    state.update({
      changes: { from: sel.head, to: sel.head + spaces, insert: "\n" + indent },
      selection: { anchor: sel.head + 1 + indent.length },
      scrollIntoView: true,
      userEvent: "input",
    }),
  );
  return true;
}
