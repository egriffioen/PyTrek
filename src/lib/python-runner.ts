"use client";

/**
 * Runs lesson activities in Pyodide inside a Web Worker, so a runaway loop
 * can't freeze the page: past the time limit the worker is stopped and a
 * fresh one starts on the next run. Pyodide (~10 MB) downloads on first use.
 *
 * Each run:
 *   0. a clean working folder holding the expedition's workspace files
 *      (e.g. byuimage.py, access.log); packages the code imports
 *      (matplotlib, Pillow) are loaded on first use, outside the time limit
 *   1. the expedition harness (fake `requests`, check helpers)
 *   2. `preload`: the student's passing code from earlier activities
 *   3. the student's code (output captured)
 *   4. the activity's check(ns, out) -> (passed, message)
 * Charts drawn with matplotlib and images the code saves come back as images.
 */

const PYODIDE_URL = "https://cdn.jsdelivr.net/pyodide/v0.26.4/full/pyodide.js";

const RUNNER_PY = String.raw`
import base64, contextlib, io, json, linecache, os, sys, traceback, warnings

HOME = os.getcwd()
if HOME not in sys.path:
    sys.path.insert(0, HOME)  # so workspace modules like byuimage.py can be imported
IMAGE_TYPES = {".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".gif": "image/gif"}

def _register(name, code):
    linecache.cache[name] = (len(code), None, code.splitlines(True), name)

def _trim(e):
    # Keep only frames from the student's own code, so errors stay readable.
    items = traceback.format_exception(type(e), e, e.__traceback__)
    keep = [items[0]] + [i for i in items[1:-1] if '"<your code>"' in i or '"<earlier activity' in i] + [items[-1]]
    return "".join(keep)

def _reset_workspace(files):
    os.chdir(HOME)
    for name in os.listdir(HOME):
        path = os.path.join(HOME, name)
        if os.path.isfile(path):
            os.remove(path)
    for name, body in files.items():
        if body.startswith("data:"):
            with open(name, "wb") as f:
                f.write(base64.b64decode(body.split(";base64,", 1)[1]))
        else:
            with open(name, "w", encoding="utf-8") as f:
                f.write(body)
    for mod in list(sys.modules):
        if mod == "byuimage":
            del sys.modules[mod]  # re-import the fresh copy

def _snapshot():
    return {n: os.path.getmtime(n) for n in os.listdir(HOME) if os.path.splitext(n)[1].lower() in IMAGE_TYPES}

def _new_images(before, workspace):
    found = []
    for name, mtime in sorted(_snapshot().items()):
        if name in workspace and before.get(name) == mtime:
            continue
        if before.get(name) != mtime:
            with open(name, "rb") as f:
                data = base64.b64encode(f.read()).decode()
            found.append({"label": name, "src": f"data:{IMAGE_TYPES[os.path.splitext(name)[1].lower()]};base64,{data}"})
    # If the code called image.show(), display just those; otherwise every new/changed image.
    shown = [f for f in found if f["label"].startswith("shown-")]
    return (shown or found)[:6]

def _figures():
    plt = sys.modules.get("matplotlib.pyplot")
    if plt is None:
        return []
    found = []
    for num in plt.get_fignums():
        buf = io.BytesIO()
        plt.figure(num).savefig(buf, format="png", dpi=80, bbox_inches="tight")
        found.append({"label": f"Figure {num}", "src": "data:image/png;base64," + base64.b64encode(buf.getvalue()).decode()})
    return found[:4]

def _close_figures():
    plt = sys.modules.get("matplotlib.pyplot")
    if plt is not None:
        plt.close("all")

def pytrek_run(payload_json):
    p = json.loads(payload_json)
    workspace = p.get("workspace") or {}
    _reset_workspace(workspace)
    os.environ["MPLBACKEND"] = "AGG"
    warnings.filterwarnings("ignore", message=".*non-interactive.*")
    _close_figures()
    hg = {"__name__": "pytrek_harness", "SITE_JSON": p["siteJson"]}
    if p["harness"]:
        exec(compile(p["harness"], "<harness>", "exec"), hg)
    ns = {"__name__": "__main__"}
    for i, code in enumerate(p["preload"]):
        name = f"<earlier activity {i + 1}>"
        _register(name, code)
        try:
            with contextlib.redirect_stdout(io.StringIO()):
                exec(compile(code, name, "exec"), ns)
        except Exception:
            pass
    _close_figures()  # only the student's own charts count
    if "LOG" in hg:
        hg["LOG"].clear()
    before = _snapshot()
    _register("<your code>", p["code"])
    buf = io.StringIO()
    try:
        with contextlib.redirect_stdout(buf):
            exec(compile(p["code"], "<your code>", "exec"), ns)
    except SyntaxError as e:
        return json.dumps({"output": buf.getvalue(), "error": "".join(traceback.format_exception_only(type(e), e)), "passed": False, "message": "Fix the error above, then run again.", "images": []})
    except Exception as e:
        images = _figures() + _new_images(before, workspace)
        _close_figures()
        return json.dumps({"output": buf.getvalue(), "error": _trim(e), "passed": False, "message": "Fix the error above, then run again.", "images": images})
    out = buf.getvalue()
    images = _figures() + _new_images(before, workspace)
    if not p["check"]:
        _close_figures()
        return json.dumps({"output": out, "error": None, "passed": None, "message": None, "images": images})
    cg = dict(hg)
    try:
        exec(compile(p["check"], "<check>", "exec"), cg)
        with contextlib.redirect_stdout(io.StringIO()):
            passed, message = cg["check"](ns, out)
    except Exception as e:
        passed, message = False, "Your code ran, but crashed while being checked:\n" + _trim(e)
    _close_figures()
    return json.dumps({"output": out, "error": None, "passed": bool(passed), "message": str(message), "images": images})
`;

const WORKER_SOURCE = `
importScripts(${JSON.stringify(PYODIDE_URL)});
const ready = (async () => {
  const py = await loadPyodide();
  await py.loadPackage(["beautifulsoup4"]);
  py.runPython(${JSON.stringify(RUNNER_PY)});
  return py;
})();
ready.then(() => postMessage({ type: "ready" }), (err) => postMessage({ type: "load-error", message: String(err) }));
self.onmessage = async (event) => {
  const py = await ready;
  const req = event.data;
  try {
    // Load what the code imports (matplotlib, PIL...) before the time limit starts.
    const allCode = [req.code, req.check || "", ...req.preload].join("\\n");
    await py.loadPackagesFromImports(allCode);
    if (/byuimage/.test(allCode)) await py.loadPackage(["pillow"]);
  } catch (err) {
    // A package that won't load shows up as an ImportError in the student's output.
  }
  postMessage({ type: "started" });
  try {
    const run = py.globals.get("pytrek_run");
    const json = run(JSON.stringify(req));
    run.destroy();
    postMessage({ type: "result", result: JSON.parse(json) });
  } catch (err) {
    postMessage({ type: "result", result: { output: "", error: String(err && err.message || err), passed: false, message: "PyTrek had a problem running your code.", images: [] } });
  }
};
`;

export type RunRequest = {
  code: string;
  check: string | null;
  harness: string;
  /** Every simulated website: host → path → text or data: URL. */
  sites: Record<string, Record<string, string>>;
  /** Files placed in the working folder each run: name → text or data: URL. */
  workspace: Record<string, string>;
  preload: string[];
};

export type RunImage = { label: string; src: string };

export type RunResult = {
  output: string;
  error: string | null;
  /** null when the activity has no check. */
  passed: boolean | null;
  message: string | null;
  /** matplotlib charts and images the code saved. */
  images: RunImage[];
};

export type RunOutcome =
  | { kind: "done"; result: RunResult }
  | { kind: "timeout"; seconds: number }
  | { kind: "load-error" };

/** Longest wait for packages like matplotlib to download before giving up. */
const PACKAGE_LOAD_LIMIT_MS = 120_000;

export class PythonRunner {
  private worker: Worker | null = null;
  private ready: Promise<void> | null = null;

  constructor(private timeLimitMs = 10_000) {}

  /** Start downloading Python early (e.g. when a coding activity opens). */
  warmUp(): Promise<void> {
    if (!this.worker) this.start();
    return this.ready!;
  }

  private start() {
    const url = URL.createObjectURL(new Blob([WORKER_SOURCE], { type: "text/javascript" }));
    const worker = new Worker(url);
    URL.revokeObjectURL(url);
    this.worker = worker;
    this.ready = new Promise((resolve, reject) => {
      const onMessage = (event: MessageEvent) => {
        if (event.data?.type === "ready") resolve();
        else if (event.data?.type === "load-error") reject(new Error(event.data.message));
        else return;
        worker.removeEventListener("message", onMessage);
      };
      worker.addEventListener("message", onMessage);
      worker.addEventListener("error", () => reject(new Error("Python couldn't start.")), { once: true });
    });
    this.ready.catch(() => this.stop());
  }

  stop() {
    this.worker?.terminate();
    this.worker = null;
    this.ready = null;
  }

  async run(request: RunRequest): Promise<RunOutcome> {
    try {
      await this.warmUp();
    } catch {
      return { kind: "load-error" };
    }
    const worker = this.worker!;
    const payload = {
      code: request.code,
      check: request.check,
      harness: request.harness,
      siteJson: JSON.stringify(request.sites),
      workspace: request.workspace,
      preload: request.preload,
    };
    return new Promise<RunOutcome>((resolve) => {
      let timer = setTimeout(() => finish({ kind: "load-error" }), PACKAGE_LOAD_LIMIT_MS);
      const finish = (outcome: RunOutcome) => {
        clearTimeout(timer);
        worker.removeEventListener("message", onMessage);
        if (outcome.kind !== "done") this.stop(); // the only way to stop a runaway loop
        resolve(outcome);
      };
      const onMessage = (event: MessageEvent) => {
        if (event.data?.type === "started") {
          // Packages are loaded; now the student's code gets the normal time limit.
          clearTimeout(timer);
          timer = setTimeout(() => finish({ kind: "timeout", seconds: this.timeLimitMs / 1000 }), this.timeLimitMs);
        } else if (event.data?.type === "result") {
          finish({ kind: "done", result: event.data.result as RunResult });
        }
      };
      worker.addEventListener("message", onMessage);
      worker.postMessage(payload);
    });
  }
}
