// Accounts and /state (stage 1 multi-user API), on a database built from worker/migrations.
// Test logins only, synthetic data only.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { startWorker, TEST, PROD } from "./harness.mjs";

const schema = readFileSync(new URL("../migrations/0001_users_and_data.sql", import.meta.url), "utf8");
const W = await startWorker({ preSql: schema, vars: { ENVIRONMENT: "test", TEST_LOGIN_ENABLED: "1" } });
async function req(method, path, token, body) {
  const r = await W.fetch(TEST + path, { method, headers: { ...(token ? { Authorization: "Bearer " + token } : {}), ...(body !== undefined ? { "Content-Type": "application/json" } : {}) },
    body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body) });
  const text = await r.text();
  let json = null; try { json = JSON.parse(text); } catch {}
  return { status: r.status, json, headers: r.headers };
}
const login = id => req("POST", "/auth/test-login", null, { test_id: id, device_id: "device1" });

test("без токена и с поддельным токеном → 401 с текстом по-украински", async () => {
  for (const [m, p, b] of [["GET", "/me"], ["GET", "/state"], ["PUT", "/state", { state_json: "{}", expected_version: 0 }], ["DELETE", "/me"]]) {
    const r = await req(m, p, null, b);
    assert.equal(r.status, 401, m + " " + p);
    assert.deepEqual(r.json, { error: "UNAUTHORIZED", message: "Потрібно увійти в обліковий запис." });
  }
  assert.equal((await req("GET", "/me", "A".repeat(43))).status, 401);
});

test("вход: тот же пользователь при повторном входе, проверка ID и метода", async () => {
  const a = await login("alice"), a2 = await req("POST", "/auth/test-login", null, { test_id: "alice" });
  assert.equal(a.status, 200); assert.equal(a.json.user_id, a2.json.user_id);
  assert.ok(a.json.token.length >= 43 && a.json.token !== a2.json.token);
  assert.equal((await req("POST", "/auth/test-login", null, { test_id: "bad id!" })).json.error, "BAD_TEST_ID");
  assert.equal((await req("POST", "/auth/test-login", null, "not json")).json.error, "BAD_REQUEST");
  assert.equal((await req("GET", "/auth/test-login")).status, 405);
  assert.equal((await req("GET", "/me", a.json.token)).json.id, a.json.user_id);
});

test("тестовый вход выключен, если TEST_LOGIN_ENABLED не задан (как на рабочем сервере)", async () => {
  const P = await startWorker({ preSql: schema });
  const r = await P.fetch(PROD + "/auth/test-login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ test_id: "alice" }) });
  assert.equal(r.status, 404);
});

test("/state: версии, конфликт 409, проверки формата и размера", async () => {
  const t1 = (await login("carol")).json.token, t2 = (await login("carol")).json.token;
  assert.deepEqual((await req("GET", "/state", t1)).json, { state_json: "{}", version: 0 });
  assert.deepEqual((await req("PUT", "/state", t1, { state_json: '{"n":[1]}', expected_version: 0 })).json, { ok: true, version: 1 });
  assert.deepEqual((await req("GET", "/state", t2)).json, { state_json: '{"n":[1]}', version: 1 });
  assert.equal((await req("PUT", "/state", t2, { state_json: '{"n":[1,2]}', expected_version: 1 })).json.version, 2);
  const c = await req("PUT", "/state", t1, { state_json: '{"n":["old"]}', expected_version: 1 });
  assert.equal(c.status, 409); assert.equal(c.json.error, "VERSION_CONFLICT"); assert.equal(c.json.version, 2);
  assert.equal((await req("PUT", "/state", t1, { state_json: '{"n":["old"]}', expected_version: 0 })).status, 409);
  assert.equal((await req("GET", "/state", t1)).json.state_json, '{"n":[1,2]}');
  assert.equal((await req("PUT", "/state", t1, { state_json: "{broken", expected_version: 2 })).json.error, "BAD_STATE");
  assert.equal((await req("PUT", "/state", t1, { state_json: "{}", expected_version: -1 })).json.error, "BAD_VERSION");
  assert.equal((await req("PUT", "/state", t1, { state_json: { a: 1 }, expected_version: 2 })).json.error, "BAD_STATE");
  const big = await req("PUT", "/state", t1, { state_json: JSON.stringify({ x: "a".repeat(1048576) }), expected_version: 2 });
  assert.equal(big.status, 413);
  assert.equal((await req("PUT", "/state", t1, { state_json: JSON.stringify({ x: "a".repeat(1000000) }), expected_version: 2 })).json.version, 3);
});

test("другой пользователь не видит чужих данных; удаление аккаунта", async () => {
  const a = (await login("dave")).json, a2 = (await login("dave")).json;
  await req("PUT", "/state", a.token, { state_json: '{"mine":true}', expected_version: 0 });
  const b = (await login("erin")).json;
  assert.deepEqual((await req("GET", "/state", b.token)).json, { state_json: "{}", version: 0 });
  assert.deepEqual((await req("DELETE", "/me", a.token)).json, { ok: true, deleted: true });
  assert.equal((await req("GET", "/me", a.token)).status, 401);
  assert.equal((await req("GET", "/me", a2.token)).status, 401, "все сессии удалены");
  const again = (await login("dave")).json;
  assert.notEqual(again.user_id, a.user_id);
  assert.deepEqual((await req("GET", "/state", again.token)).json, { state_json: "{}", version: 0 });
  assert.equal((await req("GET", "/me", b.token)).status, 200, "другой пользователь не затронут");
  for (const t of ["sessions", "user_state"]) assert.equal((await W.db.prepare(`SELECT COUNT(*) n FROM ${t} WHERE user_id = ?`).bind(a.user_id).first()).n, 0, t);
});

test("CORS и кодировка ответа", async () => {
  const r = await req("GET", "/me");
  assert.equal(r.headers.get("access-control-allow-origin"), "https://csngf7ht2v-lab.github.io");
  assert.equal(r.headers.get("content-type"), "application/json; charset=utf-8");
  const o = await W.fetch(TEST + "/state", { method: "OPTIONS" });
  assert.equal(o.headers.get("access-control-allow-origin"), "https://csngf7ht2v-lab.github.io");
  assert.match(o.headers.get("access-control-allow-methods") || "", /PUT/);
});
