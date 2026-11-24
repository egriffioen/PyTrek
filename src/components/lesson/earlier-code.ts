import { pythonLanguage } from "@codemirror/lang-python";

const DEFS = new Set(["FunctionDefinition", "DecoratedStatement", "ClassDefinition"]);

/** Top-level statements of some Python code: node type, text, and position. */
function statements(code: string) {
  const found = [];
  for (let node = pythonLanguage.parser.parse(code).topNode.firstChild; node; node = node.nextSibling) {
    found.push({ type: node.name, text: code.slice(node.from, node.to).trimEnd(), from: node.from, to: node.to });
  }
  return found;
}

/**
 * Starter code with the student's own functions from earlier activities on
 * top, so they can see what they're reusing. Imports are gathered at the very
 * top; test prints are left out. Each function appears once: passing code can
 * itself contain earlier functions (it started from this), and the newest
 * version wins, matching the order they run in.
 */
export function withEarlierCode(starter: string, earlier: string[]): string {
  const defs = new Map<string, string>();
  const imports = new Set<string>();
  for (const s of earlier.flatMap(statements)) {
    if (s.type === "ImportStatement") imports.add(s.text);
    else if (DEFS.has(s.type)) defs.set(/^(?:async\s+)?(?:def|class)\s+(\w+)/m.exec(s.text)?.[1] ?? s.text, s.text);
  }
  if (!defs.size) return starter;

  let body = starter;
  const own = statements(starter).filter((s) => s.type === "ImportStatement");
  for (const s of [...own].reverse()) body = body.slice(0, s.from) + body.slice(s.to).replace(/^[ \t]*\n/, "");
  const allImports = [...new Set([...own.map((s) => s.text), ...imports])];

  const top = allImports.length ? allImports.join("\n") + "\n\n" : "";
  return `${top}# ---- Your functions from earlier checkpoints ----\n${[...defs.values()].join("\n\n")}\n\n# ---- New code ----\n${body.trimStart()}`;
}
