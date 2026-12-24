// PROTOCOL α 2.0.0-alpha.3 «Прогрес»: every number comes from the diary through the same modules; periods, charts, tooltips,
// gaps, one entry, a year of data. Synthetic data only.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { launch, openApp } from "./helpers/app.mjs";
import { richSeed, isoDay, item } from "./helpers/alpha-seed.mjs";

const TODAY = new Date().toISOString().slice(0, 10);
let browser;
before(async () => { browser = await launch(); });
after(async () => { await browser.close(); });
const open = async (seed, o = {}) => { const a = await openApp(browser, { app: "alpha", seed, reducedMotion: "reduce", ...o }); await a.page.evaluate(() => { setTab(3); openCabinet163("progress"); }); return a; };
const num = t => Number(t.replace(/[\s\u202f\u00a0]/g, "").replace("−", "-"));

test("среднее, состояния дней, дефицит и вес — как посчитано отдельно по данным дневника", async () => {
  const seed = richSeed(TODAY), a = await open(seed), p = a.page;
  for (const [per, label] of [[7, "7 днів"], [30, "30 днів"], [90, "90 днів"]]) {
    await p.click(`.per21 button:has-text("${label}")`);
    const from = isoDay(TODAY, 1 - per), days = Object.entries(seed.days).filter(([d, v]) => d >= from && d <= TODAY && v.food.length);
    const sums = days.map(([d, v]) => ({ d, k: v.food.reduce((s, x) => s + x.k, 0) }));
    const kcal = p.locator("section", { has: p.locator('h3:text-is("Калорії")') });
    assert.equal(num(await kcal.locator(".wNow21 b").textContent()), Math.round(sums.reduce((s, x) => s + x.k, 0) / sums.length), label);
    assert.match(await kcal.textContent(), new RegExp("днів із записами: " + days.length));
    const past = sums.filter(x => x.d !== TODAY), within = past.filter(x => x.k >= 1900 * 0.9 && x.k <= 1900 * 1.05).length;
    const st = p.locator("section", { has: p.locator('h3:text-is("Виконання цілі")') });
    assert.equal(num(await st.locator(".wNow21 b").textContent()), within, "дней в пределах цели: " + label);
    const bal = p.locator("section", { has: p.locator('h3:text-is("Дефіцит і профіцит")') });
    assert.ok(Math.abs(num((await bal.locator(".wNow21 b").textContent()).replace("≈", "")) - past.reduce((s, x) => s + x.k - 2150, 0)) <= 10, "сумма относительно поддержания: " + label);
  }
  const w = Object.entries(seed.days).filter(([d, v]) => d >= isoDay(TODAY, -89) && v.weight).sort().map(([, v]) => v.weight);
  assert.equal(num(await p.textContent(".hero21c .wNow21 b")), w.at(-1));
  assert.equal(num((await p.textContent(".hero21c .dl21")).replace("кг", "")), Math.round((w.at(-1) - w[0]) * 10) / 10);
  assert.doesNotMatch(await p.textContent("#view"), /NaN|undefined|Infinity/);
  assert.deepEqual(a.errors, []);
  await a.close();
});

test("графики: нажатие показывает значение дня, цель подписана, есть легенда и таблица; БЖУ переключается", async () => {
  const a = await open(richSeed(TODAY)), p = a.page;
  const svg = p.locator('.ch21[data-chart="k"] svg'); await svg.scrollIntoViewIfNeeded();
  const r = await svg.boundingBox();
  await p.mouse.move(r.x + r.width - 40, r.y + r.height / 2);
  const tip = await p.textContent('.ch21[data-chart="k"] .tip21');
  assert.match(tip, /ккал/);
  assert.match(await p.textContent("#view"), /Ціль/);
  assert.ok(await p.locator(".leg21").count() >= 3);
  await p.click('.mt21 button:has-text("Жири")');
  assert.equal(await p.getAttribute('.mt21 button:has-text("Жири")', "aria-pressed"), "true");
  assert.ok(await p.locator('.ch21[data-chart="m"] svg .bf21').count() > 5);
  const table = p.locator('details:has(summary:has-text("Дані за днями"))'); await table.locator("summary").click();
  assert.ok(await table.locator("tr").count() > 20);
  assert.deepEqual(a.errors, []);
  await a.close();
});

test("одна запись, день без цели, запись веса, история зважувань и год данных", async () => {
  const one = richSeed(TODAY, { days: 0 }); one.goalHistory = [{ from: TODAY, k: 0, p: 0, f: 0, c: 0, w: 0, target: 0, source: "manual" }]; one.goals = { k: 0, p: 0, f: 0, c: 0, w: 0, target: 0 }; one.profile = null;
  one.days[TODAY].weight = null;
  let a = await open(one);
  assert.doesNotMatch(await a.page.textContent("#view"), /NaN|undefined|Infinity/);
  await a.page.fill("#weight [name=weight]", "70.4"); await a.page.click("#weight .primary");
  assert.equal(await a.page.evaluate(() => day().weight), 70.4);
  assert.match(await a.page.textContent(".hero21c .wNow21"), /70\.4/);
  assert.deepEqual(a.errors, []); await a.close();
  const year = richSeed(TODAY, { days: 365 });
  a = await open(year);
  const ms = await a.page.evaluate(() => { per21 = 0; const t = performance.now(); render(); return performance.now() - t; });
  assert.ok(ms < 1500, "год данных: " + Math.round(ms) + " мс");
  assert.ok(await a.page.locator('.ch21[data-chart="k"] svg .br21').count() <= 26, "длинный период — по группам дней");
  assert.equal(await a.page.evaluate(() => document.documentElement.scrollWidth), 390);
  assert.deepEqual(a.errors, []); await a.close();
});
