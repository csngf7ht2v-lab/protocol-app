// Runs the Worker code (worker/index.js) in Node: SQLite in memory stands in for D1,
// and a fake OpenAI can replace the real one. Only synthetic data and fake keys are used.
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";

export const WORKER_FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "index.js");
export const ADMIN = "test-only-fake-admin-token";
export const PROD = "https://protocol-push.ralliane1701.workers.dev";
export const TEST = "https://protocol-push-test.ralliane1701.workers.dev";

// Minimal D1 on SQLite (D1 is SQLite): prepare/bind/run/first/all, batch, exec.
export function d1(sqlite) {
  const plain = r => r && { ...r };
  const stmt = (sql, args = []) => ({
    bind: (...a) => stmt(sql, a),
    async run() { const r = sqlite.prepare(sql).run(...args); return { success: true, meta: { changes: Number(r.changes) } }; },
    async first() { return plain(sqlite.prepare(sql).get(...args)) ?? null; },
    async all() { return { success: true, results: sqlite.prepare(sql).all(...args).map(plain), meta: {} }; },
    _batch() {
      const st = sqlite.prepare(sql);
      return /^\s*(SELECT|WITH)/i.test(sql) ? { results: st.all(...args).map(plain), meta: {} }
        : { results: [], meta: { changes: Number(st.run(...args).changes) } };
    }
  });
  return {
    prepare: sql => stmt(sql),
    async batch(list) {
      sqlite.exec("BEGIN");
      try { const out = list.map(s => s._batch()); sqlite.exec("COMMIT"); return out; }
      catch (e) { sqlite.exec("ROLLBACK"); throw e; }
    },
    async exec(sql) { sqlite.exec(sql); }
  };
}

// A fresh Worker with its own empty database. preSql runs first (e.g. an old table layout).
export async function startWorker({ preSql, vars = {} } = {}) {
  const sqlite = new DatabaseSync(":memory:");
  if (preSql) sqlite.exec(preSql);
  const db = d1(sqlite);
  const mod = (await import(pathToFileURL(WORKER_FILE).href + "?" + Math.random())).default;
  const env = { DB: db, ADMIN_TOKEN: ADMIN, OPENAI_API_KEY: "sk-test-only-fake", ENVIRONMENT: "production", ...vars };
  async function fetchWorker(url, init) {
    const pending = [];
    const ctx = { waitUntil: p => pending.push(p) };
    const r = await mod.fetch(url instanceof Request ? url : new Request(url, init), env, ctx);
    await Promise.allSettled(pending);
    return r;
  }
  return { fetch: fetchWorker, db, env, sqlite };
}

// Fake OpenAI: replaces globalThis.fetch for api.openai.com; any other host is refused.
export function fakeOpenAI() {
  const state = { mode: "ok", seen: [] };
  const msg = (text, extra = {}) => ({
    status: "completed", model: "gpt-test-model",
    output: [...(extra.pre || []), { type: "message", content: [{ type: "output_text", text }] }],
    usage: { input_tokens: extra.inp ?? 1000, output_tokens: extra.out ?? 200, input_tokens_details: { cached_tokens: extra.cached ?? 0 } }
  });
  async function answer(req) {
    const url = new URL(req.url);
    if (url.hostname !== "api.openai.com") return new Response("blocked in tests", { status: 599 });
    state.seen.push(url.pathname);
    if (state.mode === "connection") throw new Error("network down");
    if (url.pathname === "/v1/audio/transcriptions")
      return Response.json(state.mode === "voiceSeconds"
        ? { text: "двісті грамів сиру", usage: { type: "duration", seconds: 4.2 } }
        : { text: "двісті грамів сиру", usage: { type: "tokens", input_tokens: 61, output_tokens: 7, input_token_details: { audio_tokens: 55, text_tokens: 6 } } });
    const body = await req.json();
    const name = body.text?.format?.name, isSearch = Array.isArray(body.tools);
    if (state.mode === "http429" && !isSearch && name !== "restaurant") return Response.json({ error: { message: "rate" } }, { status: 429 });
    if (name === "restaurant") {
      if (state.mode === "slowRoute") await new Promise(r => setTimeout(r, 13000)); // longer than the Worker's 12 s timeout
      return Response.json(msg(JSON.stringify({ chain: "McDonald's", market: "UA", order: "Біг Мак", standard: true }), { inp: 310, out: 22 }));
    }
    if (isSearch) return Response.json(msg('{"match":false}', { inp: 5400, out: 480, cached: 1000,
      pre: [{ type: "web_search_call", status: "completed", action: { type: "search" } }, { type: "web_search_call", status: "completed", action: { type: "search" } }] }));
    if (name === "nutrition_label") return Response.json(msg(JSON.stringify({ name: "Сир кисломолочний", basis: "100g", k: 120, p: 16, f: 5, c: 3, packageGrams: 200 }), { inp: 900, out: 60 }));
    if (state.mode === "incomplete") return Response.json({ ...msg("{}"), status: "incomplete" });
    if (name === "dish_correction") return Response.json(msg(JSON.stringify({ note: "Додано соус.", percent: null, changes: [{ index: -1, action: "set", item: { name: "Соус", grams: 20, k: 300, p: 1, f: 30, c: 5 } }] }), { inp: 1500, out: 90 }));
    return Response.json(msg(JSON.stringify({ name: "Борщ", note: "Оцінка.", percent: null, items: [{ name: "Борщ", grams: 350, kcal100: 50, protein100: 2, fat100: 2, carbs100: 6 }] }), { inp: 2600, out: 150, cached: 1024 }));
  }
  globalThis.fetch = (input, init = {}) => new Promise((resolve, reject) => {
    const signal = init.signal;
    if (signal?.aborted) return reject(new DOMException("aborted", "AbortError"));
    signal?.addEventListener("abort", () => reject(new DOMException("aborted", "AbortError")));
    answer(new Request(input, init)).then(resolve, reject);
  });
  return state;
}

export const photo = "data:image/jpeg;base64,/9j/" + "A".repeat(600);
export function audioClip() {
  const a = new Uint8Array(800);
  a.set([0, 0, 0, 0x20, ...Buffer.from("ftypM4A ")]);
  return a;
}
// POST with the admin key; returns status, parsed body (or text) and headers.
export async function post(w, base, path, body, key = ADMIN) {
  const bin = body instanceof Uint8Array;
  const r = await w.fetch(base + path, { method: "POST",
    headers: { ...(key ? { Authorization: "Bearer " + key } : {}), "Content-Type": bin ? "audio/mp4" : "application/json" },
    body: bin ? body : JSON.stringify(body) });
  const text = await r.text();
  let json = null; try { json = JSON.parse(text); } catch {}
  return { status: r.status, text, json, headers: r.headers };
}
export const settle = () => new Promise(r => setTimeout(r, 30));
