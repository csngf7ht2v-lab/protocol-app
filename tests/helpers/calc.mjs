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

// The norms module (1.16.15) runs in its own empty context together with the calculation module only.
const n = html.match(/\/\/ ==== NORMS MODULE 1615: START ====\n([\s\S]*?)\/\/ ==== NORMS MODULE 1615: END ====/);
if (!n) throw new Error("NORMS MODULE block not found in index.html");
export const NORMS_SOURCE = n[1];
const rawNorms = vm.runInContext(SOURCE + "\n" + NORMS_SOURCE + "\nNorms1615", vm.createContext(Object.create(null)));
export const Norms = Object.fromEntries(Object.entries(rawNorms).map(([k, v]) => [k, typeof v === "function" ? (...a) => {
  const r = v(...a); return typeof r === "object" && r !== null ? copy(r) : r;
} : copy(v)]));
