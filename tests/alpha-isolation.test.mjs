// Test build PROTOCOL α (2.0.0-alpha.3, folder alpha/): it must not touch the working version.
// Own storage keys, own Service Worker cache and scope, own manifest and icon, no cloud and no server reminders,
// copying from the working version only by hand and only one way; the calculation is the same code.
// Synthetic data only.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { launch, openApp, ROOT, ALPHA_NS, CLOUD, PUSH } from "./helpers/app.mjs";
import { V3, V4 } from "./helpers/fixtures.mjs";

const read = f => readFileSync(path.join(ROOT, f), "utf8");
const ROOT_HTML = read("index.html"), ALPHA_HTML = read("alpha/index.html"), ALPHA_SW = read("alpha/sw.js");
const block = (html, name) => {
  const m = html.match(new RegExp("// ==== " + name + ": START ====\\n([\\s\\S]*?)// ==== " + name + ": END ===="));
  assert.ok(m, name + " not found");
  return m[1];
};

let browser;
before(async () => { browser = await launch(); });
after(async () => { await browser.close(); });

test("расчёты, нормы, баланс, источник и миграции — тот же код, что в рабочей версии", () => {
  for (const name of ["CALC MODULE 1614", "NORMS MODULE 1615", "BALANCE MODULE 1617", "SOURCE MODULE 1618"])
    assert.equal(block(ALPHA_HTML, name), block(ROOT_HTML, name), name);
  const mig = html => html.slice(html.indexOf("const MIGRATIONS1613=["), html.indexOf("const SCHEMA1613"));
  assert.ok(mig(ROOT_HTML).length > 1000);
  assert.equal(mig(ALPHA_HTML), mig(ROOT_HTML), "миграции");
  assert.doesNotMatch(ROOT_HTML, /ALPHA20/, "рабочая версия не содержит кода alpha");
});

test("хранилище: localStorage только через префикс alpha20:, нет IndexedDB, cookie и sessionStorage", () => {
  const iso = block(ALPHA_HTML, "ALPHA 2.0 ISOLATION");
  const rest = ALPHA_HTML.replace(iso, "");
  const uses = rest.match(/localStorage\.[a-zA-Z]+\([^)]*\)/g) || [];
  assert.deepEqual(uses, ["localStorage.getItem(ALPHA20.prodKey)"],
    "вне блока изоляции — только чтение рабочих данных в «Скопіювати дані з робочої версії»");
  assert.doesNotMatch(rest, /Object\.keys\(localStorage\)/);
  assert.match(iso, /ns:'alpha20:'/);
  assert.ok(!"alpha20:".startsWith("protocol-"), "рабочая версия удаляет только свои ключи protocol-v1-…");
  assert.doesNotMatch(ALPHA_HTML, /indexedDB|document\.cookie|sessionStorage/);
});

test("Service Worker: свой кэш (не protocol-…), удаляет только свои кэши, работает только в папке alpha", () => {
  const name = ALPHA_SW.match(/const C = '([^']+)'/)[1];
  assert.equal(name, "alpha20-2.0.0-alpha.3");
  assert.ok(!name.startsWith("protocol-"), "рабочий SW при обновлении удаляет все кэши protocol-…");
  assert.match(ALPHA_SW, /k\.startsWith\(OWN\) && k !== C/);
  assert.match(ALPHA_SW, /\.startsWith\(self\.registration\.scope\)/, "запросы вне своей папки не перехватываются");
  assert.doesNotMatch(ALPHA_SW, /addEventListener\('push'/, "push-уведомлений нет");
  assert.match(ALPHA_SW, /const ALPHA20=/);
  assert.match(ALPHA_HTML, /serviceWorker\.register\('\.\/sw\.js',\{scope:'\.\/',updateViaCache:'none'\}\)/);
  assert.match(ALPHA_HTML, /version:'2\.0\.0-alpha\.3'/);
  assert.doesNotMatch(read("sw.js"), /alpha/i, "рабочий sw.js не изменён");
});

test("manifest и значок: своё имя PROTOCOL α, свой id и scope", () => {
  const m = JSON.parse(read("alpha/manifest.json")), prod = JSON.parse(read("manifest.json"));
  assert.equal(m.name, "PROTOCOL α");
  assert.equal(m.short_name, "PROTOCOL α");
  assert.equal(m.id, "/protocol-app/alpha/");
  assert.equal(m.scope, "./");
  assert.equal(m.start_url, "./");
  assert.equal(prod.name, "PROTOCOL", "рабочий manifest не изменён");
  assert.notEqual(read("alpha/icon.svg"), read("icon.svg"));
  assert.match(read("alpha/icon.svg"), /α/);
  assert.match(ALPHA_HTML, /<title>PROTOCOL α<\/title>/);
  assert.match(ALPHA_HTML, /apple-mobile-web-app-title" content="PROTOCOL α"/);
});

// Data of the working version on the same device (same site = same storage).
const PROD = { "protocol-v1": JSON.stringify(V4), "protocol-push-settings": JSON.stringify({ token: "synthetic-token", enabled: true }),
  "protocol-ui-theme": "light", "protocol-cloud-mode": "test", "protocol-v1-premigrate-2026-01-01T00:00:00.000Z": "{}" };

test("alpha не видит и не меняет данные рабочей версии; свои ключи — только с префиксом alpha20:", async () => {
  const a = await openApp(browser, { app: "alpha", extraStorage: PROD, query: "?cloud=test" });
  const view = await a.page.textContent("#view");
  assert.match(view, /Знайомство/, "alpha начинается с чистых данных");
  assert.match(view, /Скопіювати дані з робочої версії/);
  // work in alpha: skip intro, water, food, theme, supplements, reset of everything
  await a.page.evaluate(() => { skip1615(); water(250); });
  await a.page.evaluate(() => { day().food.push({ name: "Тест", meal: "Обід", k: 100, p: 1, f: 1, c: 1 }); save(); applyTheme163("dark", true); saveSpeech163("ru-RU"); storePush("t", false); });
  const keys = await a.page.evaluate(() => Object.fromEntries(Object.keys(localStorage).map(k => [k, localStorage.getItem(k)])));
  for (const [k, v] of Object.entries(PROD)) assert.equal(keys[k], v, "рабочий ключ не изменён: " + k);
  const own = Object.keys(keys).filter(k => !(k in PROD));
  assert.ok(own.length >= 3);
  for (const k of own) assert.ok(k.startsWith(ALPHA_NS), "ключ alpha: " + k);
  assert.ok(own.includes(ALPHA_NS + "protocol-v1"));
  assert.equal(await a.page.evaluate(() => cloudOn1612()), false, "облако выключено даже с ?cloud=test");
  assert.equal(await a.page.evaluate(() => pushEnabled()), false);
  assert.deepEqual(a.errors, []);
  await a.close();
});

test("облако и серверные напоминания: alpha не делает запросов к серверам напоминаний и облака", async () => {
  const seen = [];
  const a = await openApp(browser, { app: "alpha", query: "?cloud=test", seed: V4, answer: "СКИНУТИ", extraStorage: { [ALPHA_NS + "protocol-push-settings"]: JSON.stringify({ token: "t", enabled: true }) },
    push: (m, p) => { seen.push(m + " " + p); return { status: 200, json: {} }; } });
  await a.page.evaluate(async () => { await enablePush(); await syncPush(true); await testPush(); await disablePush(true); queueSync(); });
  await a.page.evaluate(() => { setTab(2); });
  await a.page.waitForTimeout(500);
  // a full reset with a saved key must not reset the server reminders of the working version
  await a.page.evaluate(() => resetAll());
  await a.page.waitForTimeout(300);
  assert.ok(a.dialogs.some(d => /введи СКИНУТИ/.test(d)));
  assert.equal(await a.page.evaluate(() => Object.values(state.days).flatMap(d => d.food).length + state.supp.length), 0, "данные alpha сброшены");
  assert.deepEqual(seen, [], "нет запросов к /register, /reset, /test");
  assert.equal(a.requests.filter(r => r.includes(CLOUD)).length, 0, "нет запросов к облаку");
  assert.equal(a.requests.filter(r => r.includes(PUSH)).length, 0);
  assert.match(await a.page.evaluate(() => pushStatus), /У тестовій версії α серверні нагадування вимкнено/);
  await a.close();
});

test("«Скопіювати дані з робочої версії»: только вручную, в одну сторону, со старым форматом — через миграцию", async () => {
  const prod = { "protocol-v1": JSON.stringify(V3) };
  const a = await openApp(browser, { app: "alpha", extraStorage: prod, confirm: false });
  await a.page.click("#view .copy20");
  assert.equal(await a.page.evaluate(k => localStorage.getItem(k), ALPHA_NS + "protocol-v1"), null, "отказ — ничего не скопировано");
  await a.close();

  const b = await openApp(browser, { app: "alpha", extraStorage: prod });
  await b.page.click("#view .copy20");
  const got = await b.page.evaluate(k => JSON.parse(localStorage.getItem(k)), ALPHA_NS + "protocol-v1");
  assert.deepEqual(got, V4, "данные рабочей версии формата 3 скопированы и переведены в формат 4");
  assert.equal(await b.page.evaluate(() => localStorage.getItem("protocol-v1")), prod["protocol-v1"], "рабочие данные не изменились");
  assert.ok(b.dialogs.some(d => /Робоча версія не зміниться/.test(d)));
  assert.ok(b.dialogs.some(d => /Дані скопійовано/.test(d)));
  assert.match(await b.page.textContent("#view"), /Щоденник/);
  // later changes in alpha stay in alpha
  await b.page.evaluate(() => water(500));
  assert.equal(await b.page.evaluate(() => localStorage.getItem("protocol-v1")), prod["protocol-v1"]);
  // the menu has the same button
  await b.page.click("#menuToggle");
  await b.page.click("#drawer .tools20 summary"); // alpha.2: service functions are in a folding block
  assert.equal(await b.page.isVisible("#drawer .copy20"), true);
  await b.close();

  const c = await openApp(browser, { app: "alpha" });
  await c.page.click("#view .copy20");
  assert.ok(c.dialogs.some(d => /немає даних/.test(d)));
  await c.close();
  const d = await openApp(browser, { app: "alpha", extraStorage: { "protocol-v1": JSON.stringify({ schemaVersion: 99, goals: {}, days: {} }) } });
  await d.page.click("#view .copy20");
  assert.ok(d.dialogs.some(x => /новішою версією/.test(x)));
  assert.equal(await d.page.evaluate(k => localStorage.getItem(k), ALPHA_NS + "protocol-v1"), null);
  await d.close();
});
