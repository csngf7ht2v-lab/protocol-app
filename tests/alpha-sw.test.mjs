// The two Service Workers together, in a real browser with Service Workers on (the site is served from local files
// at http://127.0.0.1:<port>/protocol-app/): the working one (scope /protocol-app/) and α (scope /protocol-app/alpha/).
// Each page is controlled by its own worker, each keeps its own cache, both open offline, and an update of either
// does not delete the other's cache or touch the other's data. Synthetic data only.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { chromium } from "playwright";
import { ROOT } from "./helpers/app.mjs";
import { V4 } from "./helpers/fixtures.mjs";

const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png" };
const override = new Map(); // path → text, to serve a "new release" of a file
let server, base, browser;
before(async () => {
  server = http.createServer((req, res) => {
    const u = new URL(req.url, "http://x");
    if (!u.pathname.startsWith("/protocol-app/")) { res.writeHead(404); return res.end(); }
    let f = u.pathname.slice("/protocol-app/".length);
    if (f === "" || f.endsWith("/")) f += "index.html";
    const p = path.join(ROOT, f);
    if (!override.has(f) && (!p.startsWith(ROOT) || !existsSync(p))) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream", "Cache-Control": "no-cache" });
    res.end(override.has(f) ? override.get(f) : readFileSync(p));
  });
  await new Promise(r => server.listen(0, "127.0.0.1", r));
  base = `http://127.0.0.1:${server.address().port}/protocol-app/`;
  browser = await chromium.launch();
});
after(async () => { await browser.close(); server.close(); });

const ready = page => page.waitForFunction(() => document.getElementById("view")?.children.length > 0);
async function controlled(page) {
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await page.reload(); await ready(page);
  return page.evaluate(() => navigator.serviceWorker.controller?.scriptURL || null);
}
const caches = page => page.evaluate(async () => (await caches.keys()).sort());
async function waitCaches(page, want) {
  for (let i = 0; i < 150; i++) { if ((await caches(page)).join() === want.join()) return; await new Promise(r => setTimeout(r, 100)); }
  assert.deepEqual(await caches(page), want);
}
const data = page => page.evaluate(() => Object.fromEntries(Object.keys(localStorage).sort().map(k => [k, localStorage.getItem(k)])));

test("два сервис-воркера: каждый управляет своей страницей, свой кэш, обе версии открываются без сети; обновления не мешают друг другу", async () => {
  override.clear();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await ctx.addInitScript(v => { if (!localStorage.getItem("protocol-v1")) localStorage.setItem("protocol-v1", v); }, JSON.stringify(V4));
  const errors = [];
  const prod = await ctx.newPage(); prod.on("pageerror", e => errors.push(String(e)));
  await prod.goto(base); await ready(prod);
  assert.equal(await controlled(prod), base + "sw.js");
  const alpha = await ctx.newPage(); alpha.on("pageerror", e => errors.push(String(e)));
  await alpha.goto(base + "alpha/"); await ready(alpha);
  assert.equal(await controlled(alpha), base + "alpha/sw.js", "alpha управляется своим SW");
  assert.equal(await prod.evaluate(() => navigator.serviceWorker.controller.scriptURL), base + "sw.js", "рабочая страница — рабочим SW");
  const scopes = await prod.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).map(r => r.scope).sort());
  assert.deepEqual(scopes, [base, base + "alpha/"]);
  assert.deepEqual(await caches(prod), ["alpha20-2.0.0-alpha.3", "protocol-1.16.18"]);
  assert.match(await prod.textContent("header"), /1\.16\.18/);
  assert.match(await alpha.textContent("header"), /2\.0 α/);
  await alpha.evaluate(() => { skip1615(); water(500); });
  const before = await data(prod);

  // without network both open from their own caches, each in its own version
  await ctx.setOffline(true);
  await prod.reload(); await ready(prod);
  await alpha.reload(); await ready(alpha);
  assert.match(await prod.textContent("header"), /1\.16\.18/);
  assert.match(await alpha.textContent("header"), /2\.0 α/);
  assert.match(await alpha.textContent("#view"), /Щоденник/);
  await ctx.setOffline(false);

  // a new release of the working version: its worker deletes old protocol-… caches, the α cache stays
  override.set("sw.js", readFileSync(path.join(ROOT, "sw.js"), "utf8").replaceAll("1.16.18", "1.16.99"));
  await prod.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); await r.update(); });
  await waitCaches(prod, ["alpha20-2.0.0-alpha.3", "protocol-1.16.99"]); // α cache is still there
  // a new release of α: downloaded in the background, waits; the page offers it, «Оновити» installs it
  next("2.0.0-alpha.4");
  await alpha.bringToFront(); // returning to the page may start the check by itself; the manual button has its own test below
  await alpha.evaluate(() => { setTab(4); swLast21 = 0; return checkUpd21(); });
  await alpha.waitForSelector("#upd21.in20");
  assert.match(await alpha.textContent("#upd21"), /Доступна нова версія.*2\.0\.0-alpha\.4/s);
  assert.equal(await alpha.evaluate(() => ALPHA20.version), "2.0.0-alpha.3", "без «Оновити» страница не меняется");
  assert.match(await alpha.textContent("#view"), /Доступна нова версія 2\.0\.0-alpha\.4/);
  await Promise.all([alpha.waitForEvent("load"), alpha.click("#upd21 .primary")]);
  await alpha.waitForFunction(() => typeof ALPHA20 !== "undefined" && ALPHA20.version === "2.0.0-alpha.4" && document.getElementById("view")?.children.length > 0);
  await waitCaches(alpha, ["alpha20-2.0.0-alpha.4", "protocol-1.16.99"]);
  // data of both versions survived both updates unchanged
  assert.deepEqual(await data(prod), before);
  assert.ok(Object.keys(before).filter(k => !k.startsWith("protocol-")).every(k => k.startsWith("alpha20:")));
  assert.ok(Object.values(JSON.parse(before["alpha20:protocol-v1"]).days).some(d => d.water === 500), "вода, добавленная в alpha");
  assert.equal(before["protocol-v1"].length > 100, true);
  assert.deepEqual(errors, []);
  await ctx.close();
});

// The next release of α on the server.
function next(v) {
  for (const f of ["index.html", "sw.js"]) override.set("alpha/" + f, readFileSync(path.join(ROOT, "alpha", f), "utf8").replaceAll("'2.0.0-alpha.3'", `'${v}'`).replaceAll("'alpha20-2.0.0-alpha.3'", `'alpha20-${v}'`));
}
async function openAlpha(ctx) {
  const p = await ctx.newPage(); p.errs = []; p.on("pageerror", e => p.errs.push(String(e)));
  await p.goto(base + "alpha/"); await ready(p); await controlled(p); return p;
}

test("обновление: заполненная форма не пропадает без согласия; «Скасувати» оставляет страницу, «Оновити» — новая версия, данные целы", async () => {
  override.clear();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } }), p = await openAlpha(ctx);
  await p.evaluate(() => { skip1615(); water(750); setTab(6); chooseCalc19("manual"); });
  await p.fill("#food [name=name]", "Недописаний запис");
  next("2.0.0-alpha.4");
  // return from the background checks by itself
  await p.evaluate(() => { swLast21 = 0; document.dispatchEvent(new Event("visibilitychange")); });
  await p.waitForSelector("#upd21.in20");
  assert.equal(await p.inputValue("#food [name=name]"), "Недописаний запис");
  await p.click("#upd21 .primary");
  assert.match(await p.textContent(".dlgWrap21"), /незбережені зміни/);
  await p.click(".dlgWrap21 [data-no]"); await p.waitForTimeout(400);
  assert.equal(await p.inputValue("#food [name=name]"), "Недописаний запис", "отказ — форма на месте");
  assert.equal(await p.evaluate(() => ALPHA20.version), "2.0.0-alpha.3");
  await p.click("#upd21 .primary"); await p.click(".dlgWrap21 .primary");
  await p.waitForFunction(() => typeof ALPHA20 !== "undefined" && ALPHA20.version === "2.0.0-alpha.4" && document.getElementById("view")?.children.length > 0);
  assert.equal(await p.evaluate(() => day().water), 750);
  await waitCaches(p, ["alpha20-2.0.0-alpha.4"]);
  // offline: opens from the cache; a manual check says so
  await ctx.setOffline(true); await p.reload(); await ready(p);
  await p.evaluate(() => { setTab(4); }); await p.click('button:has-text("Перевірити оновлення")');
  await p.waitForFunction(() => /Потрібен інтернет/.test(document.getElementById("updTx21").textContent));
  assert.deepEqual(p.errs, []);
  await ctx.close();
});

test("последняя версия: ручная проверка сообщает об этом; «Пізніше» скрывает предложение, при запуске оно появляется снова", async () => {
  override.clear();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } }), p = await openAlpha(ctx);
  await p.evaluate(() => { skip1615(); setTab(4); });
  await p.click('button:has-text("Перевірити оновлення")');
  await p.waitForFunction(() => /остання версія/.test(document.getElementById("updTx21").textContent));
  next("2.0.0-alpha.4");
  await p.click('button:has-text("Перевірити оновлення")'); await p.waitForSelector("#upd21.in20");
  await p.click('#upd21 [aria-label="Пізніше"]');
  await p.waitForSelector("#upd21:not(.in20)", { state: "attached" });
  await p.reload(); await ready(p); await p.waitForSelector("#upd21.in20");
  assert.deepEqual(p.errs, []);
  await ctx.close();
});

test("переход alpha.2 → alpha.3: в alpha.2 нет «Оновити», поэтому новая версия ставится сразу, данные целы", async () => {
  override.clear();
  const v2 = readFileSync(path.join(ROOT, "tests/fixtures/alpha2-sw.js"), "utf8");
  override.set("alpha/sw.js", v2);
  override.set("alpha/index.html", readFileSync(path.join(ROOT, "alpha/index.html"), "utf8").replaceAll("'2.0.0-alpha.3'", "'2.0.0-alpha.2'"));
  const ctx = await browser.newContext(), p = await openAlpha(ctx);
  await p.evaluate(() => { skip1615(); water(250); });
  await waitCaches(p, ["alpha20-2.0.0-alpha.2"]);
  override.clear();
  await p.evaluate(async () => { await (await navigator.serviceWorker.getRegistration()).update(); });
  await waitCaches(p, ["alpha20-2.0.0-alpha.3"]);
  await p.reload(); await ready(p);
  assert.equal(await p.evaluate(() => ALPHA20.version), "2.0.0-alpha.3");
  assert.equal(await p.evaluate(() => day().water), 250);
  await ctx.close();
});
