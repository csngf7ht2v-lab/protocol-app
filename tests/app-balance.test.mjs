// Daily balance on the screens (1.16.17): Головна, Харчування, Підсумок дня and «Сьогодні» in the cabinet.
// Past days keep their own goals, an empty day, today, the «відносно підтримання» line, the word «профіцит»,
// and no horizontal overflow at 390 and 320 px. Synthetic data only.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { launch, openApp } from "./helpers/app.mjs";
import { V3 } from "./helpers/fixtures.mjs";

let browser;
before(async () => { browser = await launch(); });
after(async () => { await browser.close(); });

const TODAY = () => new Date().toISOString().slice(0, 10);
const entry = (k, p, f, c) => ({ name: "Тест", meal: "Обід", k, p, f, c, grams: 100, unit: "g" });
const profile = { sex: "m", birthDate: null, age: 30, ageDate: "2026-12-01", height: 180, weight: 80, target: null, activity: 3, goal: "loss" };
// Goals 2100 until 12-10 (manual), then 2350 from the profile with maintenance 2760.
function seed({ withProfile = true } = {}) {
  const x = structuredClone(V3);
  x.days["2026-12-05"] = { food: [entry(2000, 150, 70, 200)], water: 0, done: [], weight: null };   // 95% of 2100 → у межах
  x.days["2026-12-06"] = { food: [], water: 500, done: [], weight: null };                          // no entries
  x.days["2026-12-15"] = { food: [entry(2500, 120, 90, 260)], water: 0, done: [], weight: null };   // over 2350, under 2760
  x.days["2026-12-16"] = { food: [entry(3000, 150, 100, 300)], water: 0, done: [], weight: null };  // over 2350 and over 2760
  x.days[TODAY()] = { food: [entry(820, 52, 30, 80)], water: 0, done: [], weight: null };
  if (withProfile) {
    x.profile = profile;
    x.goalHistory.push({ from: "2026-12-10", k: 2350, p: 144, f: 65, c: 297, w: 2400, target: 89, source: "profile", maintenance: 2760 });
    x.goals = { k: 2350, p: 144, f: 65, c: 297, w: 2400, target: 89 };
  }
  return x;
}
const screen = (a, d, js) => a.page.evaluate(([d, js]) => { changeDate(d); eval(js); return document.getElementById("view").textContent; }, [d, js]);
const home = (a, d) => screen(a, d, "setTab(0)");
const food = (a, d) => screen(a, d, "setTab(1)");
const summary = (a, d) => screen(a, d, "setTab(1);summaryOpen=true;render()").then(async t => { await a.page.evaluate(() => { summaryOpen = false; }); return t.slice(t.indexOf("Підсумок дня")); });

test("прошлый день: статус по своей цели; смена цели не меняет статус прошлых дней", async () => {
  const a = await openApp(browser, { seed: seed() });
  const d5 = await home(a, "2026-12-05");
  assert.match(d5, /Ціль: 2100 ккал/);
  assert.match(d5, /✓ У межах цілі/, "2000 из 2100 = 95%");
  // new manual goals from today: past days keep theirs
  await a.page.evaluate(() => { setTab(3); openCabinet163("goals"); });
  for (const [k, v] of Object.entries({ k: 1500, p: 100, f: 50, c: 162 })) await a.page.fill(`#goals [name=${k}]`, String(v));
  await a.page.click("#goals button.primary");
  assert.equal(await home(a, "2026-12-05"), d5, "Головна прошлого дня — без изменений");
  assert.match(await home(a, "2026-12-15"), /↑ Перевищення цілі/);
  assert.match(await home(a, TODAY()), /Ціль: 1500 ккал/, "сегодня — новая цель");
  assert.deepEqual(a.errors, []);
  await a.close();
});

test("превышение цели — «Перевищення цілі», а относительно поддержания может быть дефицит; «профіцит» только сверх поддержания", async () => {
  const a = await openApp(browser, { seed: seed() });
  const d15 = await home(a, "2026-12-15");
  assert.match(d15, /↑ Перевищення цілі/);
  assert.match(d15, /Дефіцит ≈ 260 ккал відносно підтримання \(орієнтовно, підтримання ≈ 2760 ккал\)/);
  assert.doesNotMatch(d15.replace(/<details[\s\S]*$/, "").replace(/Що це\?[\s\S]*$/, ""), /[Пп]рофіцит/, "превышение цели не названо профицитом");
  const d16 = await home(a, "2026-12-16");
  assert.match(d16, /Профіцит ≈ 240 ккал відносно підтримання/);
  await a.close();
});

test("без профиля или с ручными целями строки «відносно підтримання» нет; слово «профіцит» появляется только в подсказке", async () => {
  const a = await openApp(browser, { seed: seed({ withProfile: false }) });
  for (const d of ["2026-12-15", "2026-12-16", TODAY()]) {
    const t = await home(a, d);
    assert.doesNotMatch(t, /відносно підтримання \(/, d);
    assert.doesNotMatch(t.slice(0, t.indexOf("Що це?")), /[Пп]рофіцит/, d);
  }
  assert.match(await home(a, "2026-12-16"), /↑ Перевищення цілі/);
  await a.close();
  // profile exists, but today's goals were set by hand: no line from that date on
  const x = seed(); x.goalHistory.push({ from: "2026-12-16", k: 2350, p: 144, f: 65, c: 297, w: 2400, target: 89, source: "manual" });
  const b = await openApp(browser, { seed: x });
  assert.doesNotMatch(await home(b, "2026-12-16"), /відносно підтримання \(/);
  assert.match(await home(b, "2026-12-15"), /відносно підтримання \(/, "до ручной смены — цели из профиля");
  await b.close();
});

test("день без записей: «Записів ще немає», не «Нижче цілі»", async () => {
  const a = await openApp(browser, { seed: seed() });
  for (const t of [await home(a, "2026-12-06"), await food(a, "2026-12-06"), await summary(a, "2026-12-06")]) {
    assert.match(t, /Записів ще немає/);
    assert.doesNotMatch(t, /Нижче цілі ·|↓ Нижче цілі|Дефіцит ≈/);
  }
  await a.close();
});

test("сегодня: «Залишилось», а не «Нижче цілі»; «Поки що» для поддержания; блок «Сьогодні» в кабинете", async () => {
  const a = await openApp(browser, { seed: seed() });
  const h = await home(a, TODAY());
  assert.match(h, /БілкиЗалишилось|Залишилось 92 г/);
  assert.doesNotMatch(h, /Нижче цілі ·|↓ Нижче цілі/);
  assert.match(h, /Поки що: Дефіцит ≈ 1940 ккал відносно підтримання/);
  const f = await food(a, TODAY());
  assert.match(f, /Залишилось 1530 ккал/);
  assert.match(f, /Білки: залишилось 92 г/);
  const cab = await a.page.evaluate(() => { setTab(3); return document.querySelector(".today1617").textContent; });
  assert.equal(cab, "Сьогодні820 / 2350 ккал · Залишилось 1530 ккал");
  await a.close();
});

test("прошлый день ниже цели: «Нижче цілі» по калориям и по БЖВ, в Харчуванні и Підсумку дня то же", async () => {
  const a = await openApp(browser, { seed: seed() });
  const h = await home(a, "2026-12-01"); // 656,9 из 2100
  assert.match(h, /↓ Нижче цілі/);
  assert.match(await food(a, "2026-12-01"), /↓ Нижче цілі[\s\S]*Білки: ↓ Нижче цілі · не вистачило/);
  assert.match(await summary(a, "2026-12-01"), /↓ Нижче цілі/);
  await a.close();
});

for (const width of [390, 320]) {
  test(`ширина ${width} px: на экранах с балансом нет прокрутки вбок, подсказка «Що це?» раскрывается`, async () => {
    const a = await openApp(browser, { seed: seed() });
    await a.page.setViewportSize({ width, height: 844 });
    for (const [d, js] of [[TODAY(), "setTab(0)"], ["2026-12-15", "setTab(0)"], [TODAY(), "setTab(1);summaryOpen=true;render()"], ["2026-12-16", "setTab(1);summaryOpen=true;render()"], [TODAY(), "setTab(3)"]]) {
      await a.page.evaluate(([d, js]) => { changeDate(d); eval(js); document.querySelectorAll(".hint1617").forEach(x => x.open = true); }, [d, js]);
      assert.equal(await a.page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0, d + " " + js);
    }
    await a.page.evaluate(() => { summaryOpen = false; changeDate("2026-12-15"); setTab(0); });
    await a.page.click(".hint1617 summary");
    assert.match(await a.page.textContent(".hint1617"), /Це інший показник: можна перевищити ціль і все одно бути в дефіциті/);
    assert.deepEqual(a.errors, []);
    await a.close();
  });
}
