// Emergency AI fuse and the /admin/usage-page stats page. Fake OpenAI, synthetic data only.
import { test } from "node:test";
import assert from "node:assert/strict";
import { startWorker, fakeOpenAI, post, photo, audioClip, ADMIN, PROD } from "./harness.mjs";

const ai = fakeOpenAI();
const dish = { description: "суп" }; // fake OpenAI: 2600 + 150 = 2750 tokens per call
const rowsN = async w => (await w.db.prepare("SELECT COUNT(*) n FROM ai_call_log").first()).n;
const quota = async w => (await w.db.prepare("SELECT period, used FROM ai_usage ORDER BY period").all()).results.map(r => r.period.split(":")[0] + "=" + r.used).join(" ");
const summary = async w => JSON.parse(await (await w.fetch(PROD + "/admin/usage-summary", { headers: { Authorization: "Bearer " + ADMIN } })).text());
const now = new Date(), monthStart = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1), dayStart = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
const insert = (w, t, env, tokens, web) => w.db.prepare("INSERT INTO ai_call_log (id,created_at,environment,operation_id,operation_type,call_kind,attempt,input_tokens,output_tokens,web_search_calls,cache_hit,status) VALUES (?,?,?,?,'dish_text','main',1,?,0,?,0,'ok')")
  .bind(crypto.randomUUID(), t, env, crypto.randomUUID(), tokens, web).run();

test("токены за сутки: ровно на пределе → 429 SCAN_LIMIT, OpenAI не вызывается, счётчик 30/200 не списан", async () => {
  ai.mode = "ok";
  const F = await startWorker({ vars: { AI_FUSE_TOKENS_DAY: "5500" } });
  assert.equal((await post(F, PROD, "/analyze-dish", dish)).status, 200);
  assert.equal((await post(F, PROD, "/analyze-dish", dish)).status, 200);
  const seen = ai.seen.length, rows = await rowsN(F), q = await quota(F);
  const r = await post(F, PROD, "/analyze-dish", dish);
  assert.equal(r.status, 429);
  assert.deepEqual(r.json, { error: "SCAN_LIMIT", fuse: true, message: "ШІ тимчасово недоступний, спробуй пізніше." });
  assert.equal(ai.seen.length, seen, "OpenAI не вызывался");
  assert.equal(await rowsN(F), rows); assert.equal(await quota(F), q);
  for (const [p, b] of [["/analyze-label", { image: photo }], ["/transcribe", audioClip()]]) {
    const x = await post(F, PROD, p, b);
    assert.equal(x.status, 429, p); assert.equal(x.json.fuse, true, p);
  }
  assert.equal(ai.seen.length, seen);
  // other routes keep working while the fuse is tripped
  const plain = async (method, path, body, auth = true) => {
    const res = await F.fetch(PROD + path, { method, headers: { ...(auth ? { Authorization: "Bearer " + ADMIN } : {}), ...(body ? { "Content-Type": "application/json" } : {}) }, body: body ? JSON.stringify(body) : undefined });
    return res.status + " " + await res.text();
  };
  const root = await plain("GET", "/");
  assert.ok(root.startsWith("200") && root.includes('"version":"2.3.3"'), root);
  assert.ok((await plain("POST", "/test")).startsWith('404 {"error":"No device"}'));
  assert.ok((await plain("POST", "/register", { subscription: { endpoint: "https://x.example.com", keys: { p256dh: "AA", auth: "AA" } } })).startsWith("400"));
  assert.ok((await plain("POST", "/reset")).startsWith("200"));
  assert.ok((await plain("GET", "/me", null, false)).startsWith("401"));
  const fz = (await summary(F)).fuse;
  assert.equal(fz.tripped, true); assert.deepEqual(fz.tripped_by, ["tokens_day"]);
  assert.equal(fz.used.tokens_day, 5500); assert.equal(fz.limits.tokens_day, 5500);
  assert.equal(fz.limits.tokens_month, 3500000); assert.equal(fz.environment, "production");
});

test("на 1 токен ниже предела запрос проходит", async () => {
  const G = await startWorker({ vars: { AI_FUSE_TOKENS_DAY: "5501" } });
  await post(G, PROD, "/analyze-dish", dish); await post(G, PROD, "/analyze-dish", dish);
  assert.equal((await post(G, PROD, "/analyze-dish", dish)).status, 200);
});

test("веб-поиски за сутки: 2 из 2 → следующий ИИ-запрос остановлен", async () => {
  const H = await startWorker({ vars: { AI_FUSE_WEB_SEARCHES_DAY: "2" } });
  assert.equal((await post(H, PROD, "/analyze-dish", { description: "Біг Мак", searchMenu: true })).status, 200);
  const seen = ai.seen.length;
  assert.equal((await post(H, PROD, "/analyze-dish", dish)).status, 429);
  assert.equal(ai.seen.length, seen);
});

test("месяц: прошлый месяц и окружение test не считаются, этот месяц считается", async () => {
  const K = await startWorker({ vars: { AI_FUSE_TOKENS_MONTH: "10000" } });
  await post(K, PROD, "/analyze-dish", dish);         // creates the table, 2750 today
  await insert(K, monthStart - 3600000, "production", 50000, 0); // last month
  await insert(K, dayStart - 1, "test", 50000, 0);               // other environment
  assert.equal((await post(K, PROD, "/analyze-dish", dish)).status, 200);
  await insert(K, monthStart + 1000, "production", 4500, 0);     // 5500 + 4500 = 10000 this month
  assert.equal((await post(K, PROD, "/analyze-dish", dish)).status, 429);
  const M = await startWorker({ vars: { AI_FUSE_WEB_SEARCHES_MONTH: "3" } });
  await post(M, PROD, "/analyze-dish", dish); await insert(M, monthStart + 1, "production", 0, 3);
  assert.equal((await post(M, PROD, "/analyze-dish", dish)).status, 429);
});

test("неверные значения пределов → значения по умолчанию", async () => {
  const L = await startWorker({ vars: { AI_FUSE_TOKENS_DAY: "abc", AI_FUSE_WEB_SEARCHES_DAY: "-5" } });
  const fz = (await summary(L)).fuse;
  assert.deepEqual([fz.limits.tokens_day, fz.limits.tokens_month, fz.limits.web_searches_day, fz.limits.web_searches_month, fz.tripped], [150000, 3500000, 100, 2000, false]);
});

test("страница /admin/usage-page открывается без ключа и не содержит данных и ключей", async () => {
  const W = await startWorker();
  const page = await W.fetch(PROD + "/admin/usage-page");
  const html = await page.text();
  assert.equal(page.status, 200);
  assert.equal(page.headers.get("content-type"), "text/html; charset=utf-8");
  assert.ok(!html.includes(ADMIN) && !html.includes("sk-test"));
  assert.ok(!/localStorage|sessionStorage|indexedDB|document\.cookie|caches\.|history\.|location\.(href|search|hash)\s*=|navigator\.credentials/.test(html));
  assert.match(page.headers.get("content-security-policy"), /frame-ancestors 'none'/);
  assert.equal(page.headers.get("cache-control"), "no-store");
  assert.equal((await W.fetch(PROD + "/admin/usage-summary")).status, 401);
  assert.equal((await W.fetch(PROD + "/admin/usage-summary?format=csv")).status, 401);
});
