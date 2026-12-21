// The app in a browser: all 8 sections, version 0 data, the hidden cloud test mode, and the
// service worker accepting the new release and refusing an old one. Synthetic data only.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { launch, openApp, stored, storageKeys, ROOT, CLOUD, SITE } from "./helpers/app.mjs";
import { V0, V1, V2, V3 } from "./helpers/fixtures.mjs";
import { startWorker } from "../worker/test/harness.mjs";

let browser;
before(async () => { browser = await launch(); });
after(async () => { await browser.close(); });
const SECTIONS = [[0, "Твій день"], [1, "Харчування"], [6, "Калькулятор КБЖВ"], [5, "Рецепти"], [7, "Мої продукти та страви"], [2, "Добавки"], [3, "Особистий кабінет"], [4, "Налаштування"]];
// textContent: includes collapsed parts (meals in the diary are collapsed until tapped)
const view = (page, tab) => page.evaluate(t => { setTab(t); return document.getElementById("view").textContent; }, tab);

test("чистый запуск: версия 1.16.16, знакомство, все 8 разделов открываются без ошибок и без лишних запросов", async () => {
  const a = await openApp(browser);
  assert.equal(await a.page.textContent("h1"), "PROTOCOL / 1.16.16");
  assert.deepEqual(await a.page.$$eval("#nav button", b => b.map(x => x.textContent.slice(1))), ["Головна", "Харчування", "Калькулятор КБЖВ", "Рецепти", "Мої продукти та страви", "Добавки", "Особистий кабінет", "Налаштування"]);
  for (const [t, heading] of SECTIONS) assert.ok((await view(a.page, t)).startsWith(t === 0 ? "Знайомство" : heading), heading);
  assert.deepEqual(a.errors, []); assert.deepEqual(a.dialogs, []);
  assert.ok(!a.requests.some(r => r.includes(CLOUD)), "в обычном режиме нет запросов к облаку");
  assert.deepEqual(a.requests.filter(r => !r.includes("github.io")), [], "запросов наружу нет");
  await a.close();
});

test("запуск с данными версии 0: все разделы показывают данные, копия перед миграцией создана", async () => {
  const a = await openApp(browser, { seed: V0 });
  await a.page.evaluate(() => changeDate("2026-12-01"));
  const home = await view(a.page, 0), food = await view(a.page, 1);
  assert.match(home, /656\.9/); assert.match(home, /Ціль: 2100 ккал/); assert.match(home, /1500 \/ 2500 мл/, "цель по воде из миграции = значение по умолчанию");
  for (const name of ["Вівсянка", "Банан", "Кефір", "Салат"]) assert.ok(food.includes(name), name);
  assert.match(food, /Інше/, "запись без приёма пищи — в «Інше», как раньше");
  assert.match(await view(a.page, 7), /Кава[\s\S]*Сир 5%/);
  assert.match(await view(a.page, 2), /Вітамін D/);
  await a.page.evaluate(() => { setTab(3); openCabinet163("goals"); });
  assert.equal(await a.page.inputValue("#goals [name=k]"), "2100");
  assert.equal(await a.page.inputValue("#goals [name=target]"), "89");
  await a.page.evaluate(() => { setTab(3); openCabinet163("progress"); });
  assert.match(await a.page.textContent("#view"), /82 кг/);
  for (const [t, heading] of SECTIONS) assert.ok((await view(a.page, t)).startsWith(heading), heading);
  assert.equal((await storageKeys(a.page)).filter(k => k.startsWith("protocol-v1-premigrate-")).length, 1);
  assert.deepEqual(await stored(a.page), V3);
  assert.deepEqual(a.errors, []); assert.deepEqual(a.dialogs, []);
  await a.close();
});

// ---- hidden cloud test mode, against the Worker code running in this process
const schema = readFileSync(path.join(ROOT, "worker/migrations/0001_users_and_data.sql"), "utf8");
async function cloud() { return startWorker({ preSql: schema, vars: { ENVIRONMENT: "test", TEST_LOGIN_ENABLED: "1" } }); }
async function api(w, method, p, token, body) {
  const r = await w.fetch(CLOUD + p, { method, headers: { ...(token ? { Authorization: "Bearer " + token } : {}), ...(body ? { "Content-Type": "application/json" } : {}) }, body: body ? JSON.stringify(body) : undefined });
  return r.json();
}
async function serverHas(w, id, state) {
  const { token } = await api(w, "POST", "/auth/test-login", null, { test_id: id });
  if (state !== undefined) await api(w, "PUT", "/state", token, { state_json: JSON.stringify(state), expected_version: 0 });
  return token;
}
async function login(a, id) {
  await a.page.evaluate(() => setTab(3));
  await a.page.fill("#cloudId1612", id);
  await a.page.click("text=Увійти");
}
const status = a => a.page.evaluate(() => document.getElementById("cloudStatus1612")?.textContent || "");
const waitStatus = (a, text) => a.page.waitForFunction(t => document.getElementById("cloudStatus1612")?.textContent === t, text, { timeout: 8000 });

test("?cloud=test: вход и выгрузка данных; в облако уходит schemaVersion", async () => {
  const w = await cloud();
  const a = await openApp(browser, { seed: V0, query: "?cloud=test", worker: w });
  assert.match(await view(a.page, 3), /Хмара · тестовий режим/);
  await login(a, "ui-upload");
  await waitStatus(a, "Збережено в хмарі");
  const token = await serverHas(w, "ui-upload");
  const srv = await api(w, "GET", "/state", token);
  assert.equal(srv.version, 1);
  assert.deepEqual(JSON.parse(srv.state_json), await stored(a.page));
  assert.equal(JSON.parse(srv.state_json).schemaVersion, 3);
  assert.deepEqual(a.errors, []);
  await a.close();
});

test("?cloud=test: в облаке те же данные от старой версии (без schemaVersion) — выбор не спрашивается", async () => {
  const w = await cloud();
  await serverHas(w, "ui-old-device", V0);
  const a = await openApp(browser, { seed: V0, query: "?cloud=test", worker: w });
  await login(a, "ui-old-device");
  await waitStatus(a, "Збережено в хмарі");
  assert.equal(await a.page.$("#cloudAsk1612"), null, "окна «Дані відрізняються» нет");
  assert.deepEqual(await stored(a.page), V3);
  await a.close();
});

test("?cloud=test: пустое устройство берёт старые данные из облака и мигрирует их", async () => {
  const w = await cloud();
  await serverHas(w, "ui-pull-old", V0);
  const a = await openApp(browser, { query: "?cloud=test", worker: w });
  await login(a, "ui-pull-old");
  await waitStatus(a, "Збережено в хмарі");
  assert.deepEqual(await stored(a.page), V3);
  assert.equal(await view(a.page, 0).then(t => t.startsWith("Твій день")), true, "данные из облака — знакомство не показывается");
  assert.equal((await storageKeys(a.page)).filter(k => k.startsWith("protocol-v1-backup-")).length, 0, "локальных данных не было — копировать нечего");
  await a.close();
});

test("?cloud=test: в облаке данные новее приложения — не применяются, понятное сообщение", async () => {
  const w = await cloud();
  await serverHas(w, "ui-newer", { ...V3, schemaVersion: 4 });
  const a = await openApp(browser, { query: "?cloud=test", worker: w });
  await login(a, "ui-newer");
  await waitStatus(a, "Помилка синхронізації");
  assert.ok(a.dialogs.includes("alert: Дані в хмарі створено новішою версією PROTOCOL. Онови застосунок. Дані на цьому пристрої не змінено."), a.dialogs.join(" | "));
  assert.equal(await a.page.evaluate(() => localStorage.getItem("protocol-v1")), null);
  await a.close();
});

test("?cloud=test: разные данные — как раньше спрашивается выбор", async () => {
  const w = await cloud();
  await serverHas(w, "ui-conflict", { ...V1, goals: { ...V1.goals, k: 1800 } });
  const a = await openApp(browser, { seed: V0, query: "?cloud=test", worker: w });
  await login(a, "ui-conflict");
  await a.page.waitForSelector("#cloudAsk1612", { timeout: 8000 });
  await a.page.click("[data-pick=cloud]");
  await waitStatus(a, "Збережено в хмарі");
  assert.equal((await stored(a.page)).goals.k, 1800);
  assert.equal((await storageKeys(a.page)).filter(k => k.startsWith("protocol-v1-backup-")).length, 1, "перед заменой сохранена копия устройства");
  await a.close();
});

// ---- service worker on a real local server (service workers need http://127.0.0.1, not routed pages)
function siteServer() {
  let indexHtml = readFileSync(path.join(ROOT, "index.html"), "utf8");
  const server = http.createServer((req, res) => {
    const file = decodeURIComponent(new URL(req.url, "http://x").pathname.slice(1)) || "index.html";
    if (file === "index.html") { res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" }); return res.end(indexHtml); }
    const p = path.join(ROOT, file);
    if (!p.startsWith(ROOT) || !existsSync(p) || !["sw.js", "manifest.json", "icon.svg"].includes(file)) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { "Content-Type": { js: "text/javascript", json: "application/json", svg: "image/svg+xml" }[file.split(".").pop()] });
    res.end(readFileSync(p));
  });
  server.unref(); // a failed check must not keep the test process running
  return new Promise(r => server.listen(0, "127.0.0.1", () => r({ url: `http://127.0.0.1:${server.address().port}/`, set: h => { indexHtml = h; }, close: () => server.close() })));
}
const NEW_HTML = readFileSync(path.join(ROOT, "index.html"), "utf8");
// An "old release": the previous version number and without this release's marker (see sw.js).
const VERSION = NEW_HTML.match(/PROTOCOL<span[^>]*> \/ (1\.16\.(\d+))</);
const MARKER = readFileSync(path.join(ROOT, "sw.js"), "utf8").match(/includes\('([^']+)'\)/)[1];
const OLD_HTML = NEW_HTML.replace("/ " + VERSION[1] + "</span>", "/ 1.16." + (VERSION[2] - 1) + "</span>").replaceAll(MARKER, "const OldRelease=(");
const NEXT_HTML = NEW_HTML.replace("</body>", "<!-- next deploy --></body>");

test("service worker: принимает новую страницу, отклоняет старую, берёт следующую", async () => {
  const s = await siteServer();
  const ctx = await browser.newContext();
  await ctx.route(u => !u.href.startsWith(s.url), r => r.abort());
  const page = await ctx.newPage();
  await page.goto(s.url);
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null, null, { timeout: 15000 });
  const cacheName = "protocol-" + VERSION[1];
  const caches1 = await page.evaluate(async c => [await caches.keys(), (await (await caches.open(c)).keys()).map(r => new URL(r.url).pathname)], cacheName);
  assert.deepEqual(caches1[0], [cacheName]);
  assert.ok(caches1[1].includes("/index.html"), caches1[1].join());
  s.set(OLD_HTML);
  await page.reload();
  assert.equal(await page.textContent("h1"), "PROTOCOL / " + VERSION[1], "старая страница отклонена, показана сохранённая новая");
  s.set(NEXT_HTML);
  await page.reload();
  assert.ok((await page.content()).includes("<!-- next deploy -->"), "следующая выкладка с тем же маркером принята");
  await ctx.close(); s.close();
});

test("service worker: не устанавливается, если на сервере ещё старая страница без маркера", async () => {
  const s = await siteServer();
  s.set(OLD_HTML);
  const ctx = await browser.newContext();
  await ctx.route(u => !u.href.startsWith(s.url), r => r.abort());
  const page = await ctx.newPage();
  page.on("pageerror", () => {}); // the synthetic old page is not a working app
  await page.goto(s.url);
  await page.waitForTimeout(2500);
  const r = await page.evaluate(async () => ({ active: !!(await navigator.serviceWorker.getRegistration())?.active,
    saved: await Promise.all((await caches.keys()).map(async k => (await (await caches.open(k)).keys()).length)) }));
  assert.equal(r.active, false, "service worker не активен");
  assert.ok(r.saved.every(n => n === 0), "в кеш ничего не сохранено (пустой кеш создаётся до проверки, так было и раньше)");
  await ctx.close(); s.close();
});
