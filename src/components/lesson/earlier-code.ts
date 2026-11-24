import { pythonLanguage } from "@codemirror/lang-python";

const KEEP = new Set(["FunctionDefinition", "DecoratedStatement", "ClassDefinition"]);

/** Top-level imports and functions in a student's code (not their test prints). */
function parts(code: string) {
  const imports: string[] = [];
  const defs: string[] = [];
  for (let node = pythonLanguage.parser.parse(code).topNode.firstChild; node; node = node.nextSibling) {
    const text = code.slice(node.from, node.to).trimEnd();
    if (node.name === "ImportStatement") imports.push(text);
    else if (KEEP.has(node.name)) defs.push(text);
  }
  return { imports, defs };
}

/**
 * Starter code with the student's own functions from earlier activities on
 * top, so they can see what they're reusing (activity header: includeEarlier).
 */
export function withEarlierCode(starter: string, earlier: string[]): string {
  const found = earlier.map(parts);
  const imports = [...new Set(found.flatMap((p) => p.imports))];
  const defs = found.flatMap((p) => p.defs);
  if (!defs.length) return starter;
  const top = imports.length ? imports.join("\n") + "\n\n" : "";
  return `${top}# ---- Your functions from earlier checkpoints ----\n${defs.join("\n\n")}\n\n# ---- New code ----\n${starter}`;
}
