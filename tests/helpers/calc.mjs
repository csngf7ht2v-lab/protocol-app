// Loads the calculation module (the CALC MODULE block of index.html) into an empty JavaScript
// context: no page, no window, no storage. If the module used any of them, it would fail here.
import { readFileSync } from "node:fs";
import vm from "node:vm";
import path from "node:path";
import { ROOT } from "./app.mjs";

const html = readFileSync(path.join(ROOT, "index.html"), "utf8");
const m = html.match(/\/\/ ==== CALC MODULE 1614: START ====\n([\s\S]*?)\/\/ ==== CALC MODULE 1614: END ====/);
if (!m) throw new Error("CALC MODULE block not found in index.html");
export const SOURCE = m[1];
const raw = vm.runInContext(SOURCE + "\nCalc1614", vm.createContext(Object.create(null)));
// Results are copied into this realm so that assert.deepStrictEqual compares plain objects.
const copy = v => v === undefined ? undefined : JSON.parse(JSON.stringify(v, (k, x) => Number.isNaN(x) ? "NaN" : x));
export const Calc = Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, typeof v === "function" ? (...a) => {
  const r = v(...a); return typeof r === "object" && r !== null ? copy(r) : r;
} : copy(v)]));
