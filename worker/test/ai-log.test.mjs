// AI cost log (ai_call_log) and /admin/usage-summary. Fake OpenAI, synthetic data only.
import { test } from "node:test";
import assert from "node:assert/strict";
import { startWorker, fakeOpenAI, post, settle, photo, audioClip, ADMIN, PROD, TEST } from "./harness.mjs";

const ai = fakeOpenAI();
const audio = audioClip();
const prev = { name: "Борщ", percent: 100, context: "СЕКРЕТНИЙ-КОНТЕКСТ", items: [{ name: "Борщ", grams: 350, k: 50, p: 2, f: 2, c: 6 }] };
// name, fake OpenAI mode, route, body, environment ("host" = taken from the test Worker address), expected status, expected log rows
const scenarios = [
  ["label (ok)", "ok", "/analyze-label", { image: photo }, "production", 200, [["main", "ok", null]], "label"],
  ["dish_photo (ok)", "ok", "/analyze-dish", { image: photo, description: "СЕКРЕТНА-СТРАВА борщ" }, "production", 200, [["main", "ok", null]], "dish_photo"],
  ["dish_text (ok)", "ok", "/analyze-dish", { description: "СЕКРЕТНА-СТРАВА тарілка борщу" }, "production", 200, [["main", "ok", null]], "dish_text"],
  ["menu_search (2 web searches)", "ok", "/analyze-dish", { description: "СЕКРЕТНЕ-МЕНЮ Біг Мак з Мака", searchMenu: true }, "production", 200,
    [["menu_search", "ok", null], ["menu_search", "ok", null], ["main", "ok", null]], "menu_search"],
  ["follow_up (ok)", "ok", "/analyze-dish", { description: "СЕКРЕТНЕ-УТОЧНЕННЯ додай соус", previous: prev }, "production", 200, [["main", "ok", null]], "follow_up"],
  ["voice (tokens)", "ok", "/transcribe?lang=uk", audio, "production", 200, [["main", "ok", null]], "voice"],
  ["voice (seconds, test env)", "voiceSeconds", "/transcribe", audio, "test", 200, [["main", "ok", null]], "voice"],
  ["dish_text (test env by address)", "ok", "/analyze-dish", { description: "СЕКРЕТНА-СТРАВА вареники" }, "host", 200, [["main", "ok", null]], "dish_text"],
  ["dish_text (OpenAI 429)", "http429", "/analyze-dish", { description: "СЕКРЕТНА-СТРАВА суп" }, "production", 502, [["main", "error", "http_429"]], "dish_text"],
  ["label (OpenAI 429)", "http429", "/analyze-label", { image: photo }, "production", 502, [["main", "error", "http_429"]], "label"],
  ["dish_text (status incomplete)", "incomplete", "/analyze-dish", { description: "СЕКРЕТНА-СТРАВА каша" }, "production", 422, [["main", "error", "status_incomplete"]], "dish_text"],
  ["voice (no connection)", "connection", "/transcribe", audio, "production", 502, [["main", "error", "connection"]], "voice"],
  ["menu_search (route call timeout)", "slowRoute", "/analyze-dish", { description: "СЕКРЕТНЕ-МЕНЮ картопля фрі", searchMenu: true }, "production", 200,
    [["menu_search", "error", "timeout"], ["main", "ok", null]], "menu_search"],
];

const W = await startWorker();
const logRows = async () => (await W.db.prepare("SELECT * FROM ai_call_log ORDER BY created_at, rowid").all()).results;

for (const [name, mode, path, body, where, status, expectRows, type] of scenarios) {
  test(`сценарий ${name}: ответ ${status}, строки журнала ${JSON.stringify(expectRows)}`, async () => {
    ai.mode = mode;
    W.env.ENVIRONMENT = where === "host" ? undefined : where;
    const base = where === "host" ? TEST : PROD;
    await W.db.exec("DELETE FROM ai_usage;").catch(() => {});
    const before = (await logRows().catch(() => [])).length;
    const r = await post(W, base, path, body);
    await settle();
    assert.equal(r.status, status, r.text.slice(0, 200));
    const rows = (await logRows()).slice(before);
    assert.deepEqual(rows.map(x => [x.call_kind, x.status, x.error_code]), expectRows);
    assert.equal(new Set(rows.map(x => x.operation_id)).size, 1, "одна операция");
    assert.ok(rows.every(x => x.operation_type === type), "тип операции " + type);
    const wantEnv = where === "production" ? "production" : "test";
    assert.ok(rows.every((x, i) => x.attempt === i + 1 && x.cache_hit === 0 && x.environment === wantEnv && x.user_id === null));
  });
}

test("содержимое строк: токены, аудио, веб-поиски, тайм-аут", async () => {
  const all = await logRows();
  const ms = all.find(r => r.call_kind === "menu_search" && r.web_search_calls > 0);
  assert.deepEqual([ms.web_search_calls, ms.input_tokens, ms.output_tokens, ms.cached_input_tokens], [2, 5400, 480, 1000]);
  const dp = all.find(r => r.operation_type === "dish_photo");
  assert.deepEqual([dp.input_tokens, dp.output_tokens, dp.cached_input_tokens, dp.model], [2600, 150, 1024, "gpt-test-model"]);
  const vo = all.find(r => r.operation_type === "voice" && r.status === "ok" && r.environment === "production");
  assert.deepEqual([vo.input_tokens, vo.output_tokens, vo.audio_tokens, vo.audio_seconds], [61, 7, 55, null]);
  const vs = all.find(r => r.operation_type === "voice" && r.environment === "test");
  assert.deepEqual([vs.audio_seconds, vs.audio_tokens, vs.input_tokens], [4.2, null, null]);
  assert.ok(all.filter(r => r.operation_type !== "voice").every(r => r.audio_seconds === null && r.audio_tokens === null));
  assert.ok(all.find(r => r.error_code === "timeout").duration_ms >= 11500);
  assert.ok(all.every(r => Number.isInteger(r.duration_ms) && r.created_at > 0));
});

test("в журнале нет содержимого запросов, ответов и ключей", async () => {
  const dump = JSON.stringify(await logRows());
  for (const s of ["СЕКРЕТ", "Борщ", "борщ", "Біг", "Мак", "/9j/", "AAAA", "двісті", "Соус", "Сир", "sk-test", ADMIN]) assert.ok(!dump.includes(s), s);
});

const get = async (q, key = ADMIN) => {
  const r = await W.fetch(PROD + "/admin/usage-summary" + q, { headers: key ? { Authorization: "Bearer " + key } : {} });
  return { status: r.status, type: r.headers.get("content-type"), disp: r.headers.get("content-disposition"), text: await r.text() };
};
// Expected numbers computed by hand from the rows, per environment + type.
function expected(rows) {
  const ops = {};
  for (const r of rows) {
    const o = ops[r.operation_id] ??= { env: r.environment, type: r.operation_type, calls: 0, inp: 0, out: 0, ws: 0, err: 0, start: Infinity, end: 0, cache: 0 };
    o.calls++; o.inp += r.input_tokens || 0; o.out += r.output_tokens || 0; o.ws += r.web_search_calls; o.err += r.status === "error"; o.cache += r.cache_hit;
    o.start = Math.min(o.start, r.created_at); o.end = Math.max(o.end, r.created_at + (r.duration_ms || 0));
  }
  const e = {};
  for (const o of Object.values(ops)) {
    const x = e[o.env + "/" + o.type] ??= { operations: 0, calls: 0, inps: [], outs: [], durs: [], ws: 0, err: 0, opErr: 0, cache: 0 };
    x.operations++; x.calls += o.calls; x.inps.push(o.inp); x.outs.push(o.out); x.durs.push(o.end - o.start); x.ws += o.ws; x.err += o.err; x.opErr += o.err > 0; x.cache += o.cache;
  }
  return { e, n: Object.keys(ops).length };
}
const avg = a => Math.round(a.reduce((x, y) => x + y, 0) / a.length * 10) / 10;
function same(row, x) {
  return !!x && row.operations === x.operations && row.calls === x.calls && row.avg_input_tokens === avg(x.inps) && row.max_input_tokens === Math.max(...x.inps) &&
    row.avg_output_tokens === avg(x.outs) && row.max_output_tokens === Math.max(...x.outs) && row.web_search_calls === x.ws &&
    row.error_calls === x.err && row.operations_with_errors === x.opErr && row.cache_hits === x.cache &&
    row.avg_total_duration_ms === avg(x.durs) && row.max_total_duration_ms === Math.max(...x.durs);
}

test("сводка JSON: числа по окружениям и типам совпадают с подсчётом вручную", async () => {
  const s = await get(""), sum = JSON.parse(s.text), all = await logRows(), ex = expected(all);
  assert.equal(s.status, 200); assert.equal(sum.environment, "all");
  assert.equal((await get("?format=json")).text.replace(/"generated_at":"[^"]+"/, ""), s.text.replace(/"generated_at":"[^"]+"/, ""));
  assert.equal(sum.by_operation_type.length, Object.keys(ex.e).length);
  for (const r of sum.by_operation_type) assert.ok(same(r, ex.e[r.environment + "/" + r.operation_type]), JSON.stringify(r));
  assert.ok(sum.by_operation_type.find(r => r.operation_type === "menu_search").max_total_duration_ms >= 12000);
  assert.equal(sum.by_operation_type.find(r => r.environment === "test" && r.operation_type === "voice").audio_seconds, 4.2);
  assert.equal(sum.by_operation_type.find(r => r.environment === "production" && r.operation_type === "voice").audio_tokens, 55);
  const today = new Date().toISOString().slice(0, 10);
  assert.ok(sum.by_day.every(r => r.day === today));
  assert.equal(sum.by_day.reduce((a, r) => a + r.operations, 0), ex.n);
  assert.ok(sum.totals_30d && sum.fuse, "есть totals_30d и fuse");
});

test("фильтр ?environment= и CSV", async () => {
  const all = await logRows();
  for (const envName of ["production", "test"]) {
    const f = JSON.parse((await get("?environment=" + envName)).text), ex = expected(all.filter(r => r.environment === envName));
    assert.equal(f.environment, envName);
    assert.ok(f.by_operation_type.every(r => r.environment === envName && same(r, ex.e[envName + "/" + r.operation_type])));
    assert.ok(f.by_day.every(r => r.environment === envName) && f.by_model.every(r => r.environment === envName));
    assert.equal(f.by_day.reduce((a, r) => a + r.operations, 0), ex.n);
  }
  const csv = await get("?format=csv&environment=production");
  assert.equal(csv.status, 200); assert.equal(csv.type, "text/csv; charset=utf-8");
  assert.match(csv.disp, /attachment; filename="ai-usage-production-\d{4}-\d\d-\d\d\.csv"/);
  const lines = csv.text.trim().split("\r\n"), head = lines[0].split(",");
  const days = JSON.parse((await get("?environment=production")).text).by_day;
  assert.equal(lines.length - 1, days.length);
  lines.slice(1).forEach((l, i) => { const v = l.split(","); head.forEach((h, j) => assert.equal(String(days[i][h] ?? ""), v[j], h)); });
  assert.ok(!head.includes("user_id") && !head.includes("operation_id"));
  assert.ok(!/СЕКРЕТ|Борщ|\/9j\/|двісті/.test(csv.text));
  assert.ok((await get("?format=csv")).disp.includes("ai-usage-all-"));
  assert.ok(!/price|cost|usd|\$/i.test((await get("")).text + csv.text), "цен нет");
});

test("запись 40-дневной давности: в итогах есть, в разбивке по дням нет", async () => {
  const before = JSON.parse((await get("")).text).by_operation_type.find(r => r.environment === "production" && r.operation_type === "label").operations;
  await W.db.prepare("INSERT INTO ai_call_log (id,created_at,environment,operation_id,operation_type,call_kind,attempt,model,input_tokens,output_tokens,cached_input_tokens,web_search_calls,cache_hit,duration_ms,status,error_code,user_id) VALUES ('old',?,'production','old-op','label','main',1,'m',5,5,0,0,0,1,'ok',NULL,NULL)").bind(Date.now() - 40 * 86400000).run();
  const s = JSON.parse((await get("")).text), today = new Date().toISOString().slice(0, 10);
  assert.ok(!s.by_day.some(r => r.day < today));
  assert.equal(s.by_operation_type.find(r => r.environment === "production" && r.operation_type === "label").operations, before + 1);
});

test("сводка: неверные параметры → 400, без ключа → 401, POST → 405", async () => {
  for (const q of ["?format=xml", "?environment=prod", "?format=csv&environment=staging"]) assert.equal((await get(q)).status, 400, q);
  assert.equal((await get("?format=csv", null)).status, 401);
  assert.equal((await get("", "wrong-key")).status, 401);
  assert.equal((await W.fetch(PROD + "/admin/usage-summary", { method: "POST", headers: { Authorization: "Bearer " + ADMIN } })).status, 405);
});

test("сбой записи журнала не меняет ответ пользователю", async () => {
  const B = await startWorker({ preSql: "CREATE TABLE ai_call_log (broken TEXT);" }); // every INSERT fails
  const N = await startWorker();
  for (const [, mode, path, body] of scenarios.filter(s => ["dish_text (ok)", "menu_search (2 web searches)", "voice (tokens)", "label (OpenAI 429)"].includes(s[0]))) {
    ai.mode = mode;
    const a = await post(B, PROD, path, body), b = await post(N, PROD, path, body);
    assert.equal(a.status, b.status, path);
    assert.equal(a.text, b.text, path);
  }
  await settle();
  assert.equal((await B.db.prepare("SELECT COUNT(*) n FROM ai_call_log").first()).n, 0);
});

test("таблица по первой версии 0002 дополняется недостающими колонками", async () => {
  const OLD = `CREATE TABLE ai_call_log (id TEXT PRIMARY KEY, created_at INTEGER NOT NULL, operation_id TEXT NOT NULL, operation_type TEXT NOT NULL, call_kind TEXT NOT NULL, model TEXT, input_tokens INTEGER, output_tokens INTEGER, cached_input_tokens INTEGER, web_search_calls INTEGER NOT NULL DEFAULT 0, duration_ms INTEGER, status TEXT NOT NULL CHECK (status IN ('ok', 'error')), error_code TEXT, user_id TEXT);
    INSERT INTO ai_call_log VALUES ('old1', 1, 'op-old', 'label', 'main', 'm', 10, 2, 0, 0, 5, 'ok', NULL, NULL);`;
  const U = await startWorker({ preSql: OLD, vars: { ENVIRONMENT: "test" } });
  ai.mode = "ok";
  assert.equal((await post(U, PROD, "/analyze-dish", { description: "суп" })).status, 200);
  const cols = (await U.db.prepare("PRAGMA table_info(ai_call_log)").all()).results.map(c => c.name);
  for (const c of ["environment", "attempt", "audio_seconds", "audio_tokens", "cache_hit"]) assert.ok(cols.includes(c), c);
  const rows = (await U.db.prepare("SELECT id, environment, attempt FROM ai_call_log ORDER BY created_at").all()).results;
  assert.equal(rows.length, 2);
  assert.deepEqual([rows[0].id, rows[0].environment, rows[1].environment, rows[1].attempt], ["old1", "unknown", "test", 1]);
});
