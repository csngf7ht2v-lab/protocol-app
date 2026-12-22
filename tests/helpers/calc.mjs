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

// The balance module (1.16.17), in its own empty context.
const bl = html.match(/\/\/ ==== BALANCE MODULE 1617: START ====\n([\s\S]*?)\/\/ ==== BALANCE MODULE 1617: END ====/);
if (!bl) throw new Error("BALANCE MODULE block not found in index.html");
export const BALANCE_SOURCE = bl[1];
const rawBalance = vm.runInContext(BALANCE_SOURCE + "\nBalance1617", vm.createContext(Object.create(null)));
export const Balance = Object.fromEntries(Object.entries(rawBalance).map(([k, v]) => [k, typeof v === "function" ? (...a) => {
  const r = v(...a); return typeof r === "object" && r !== null ? copy(r) : r;
} : copy(v)]));

// The source module (1.16.18), in its own empty context.
const sr = html.match(/\/\/ ==== SOURCE MODULE 1618: START ====\n([\s\S]*?)\/\/ ==== SOURCE MODULE 1618: END ====/);
if (!sr) throw new Error("SOURCE MODULE block not found in index.html");
export const SOURCE_SOURCE = sr[1];
const rawSource = vm.runInContext(SOURCE_SOURCE + "\nSource1618", vm.createContext(Object.create(null)));
export const Source = Object.fromEntries(Object.entries(rawSource).map(([k, v]) => [k, typeof v === "function" ? (...a) => {
  const r = v(...a); return typeof r === "object" && r !== null ? copy(r) : r;
} : copy(v)]));
