// Profile and personal norms in the browser (1.16.15): onboarding on a clean install only, «Пропустити»,
// the profile in «Особистий кабінет», the «Нові норми» window (nothing applied without «Застосувати»),
// age limits, the check of manual goals, the weight offer, and goals by date. Synthetic data only.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { launch, openApp, stored } from "./helpers/app.mjs";
import { V0, V3 } from "./helpers/fixtures.mjs";

let browser;
before(async () => { browser = await launch(); });
after(async () => { await browser.close(); });
const heading = a => a.page.locator("#view h2").first().textContent();
const DEFAULT_GOALS = { k: 2300, p: 210, f: 70, c: 208, w: 2500, target: 89 };

async function fillProfile(page, p) {
  const f = page.locator("#profile1615");
  if (p.sex !== undefined) await f.locator("[name=sex]").selectOption(p.sex);
  if (p.birthDate !== undefined) await f.locator("[name=birthDate]").fill(p.birthDate);
  for (const k of ["age", "height", "weight", "target"]) if (p[k] !== undefined) await f.locator(`[name=${k}]`).fill(String(p[k]));
  if (p.activity !== undefined) await f.locator("[name=activity]").selectOption(String(p.activity));
  if (p.goal !== undefined) await f.locator("[name=goal]").selectOption(p.goal);
}
const save = page => page.locator("#profile1615 button.primary").click();
const MAN = { sex: "m", age: 30, height: 180, weight: 80, activity: 3, goal: "maintain" };

test("новая установка: знакомство; существующие данные (версия 0 и 3) — без знакомства", async () => {
  const a = await openApp(browser);
  assert.equal(await heading(a), "Знайомство");
  assert.ok(await a.page.isVisible("text=Пропустити, налаштую пізніше"));
  await a.close();
  for (const seed of [V0, V3]) {
    const b = await openApp(browser, { seed });
    assert.equal(await heading(b), "Твій день");
    assert.equal(await b.page.$("#profile1615"), null);
    await b.close();
  }
});

test("знакомство: профиль сохраняется, окно «Нові норми» ничего не применяет без «Застосувати»", async () => {
  const a = await openApp(browser);
  await fillProfile(a.page, MAN);
  await save(a.page);
  await a.page.waitForSelector("#norms1615");
  const text = await a.page.textContent("#norms1615");
  assert.match(text, /Нові норми2760 ккал · Б 128 \/ Ж 77 \/ В 389 г · вода 2400 мл/);
  assert.match(text, /Зараз: 2300 ккал · Б 210 \/ Ж 70 \/ В 208 г · вода 2500 мл/);
  assert.ok(text.includes("Орієнтовні значення, не є медичною рекомендацією. Якщо є захворювання, вагітність або ти приймаєш ліки, порадься з лікарем."));
  let s = await stored(a.page);
  assert.equal(s.profile.sex, "m"); assert.equal(s.profile.age, 30); assert.equal(s.profile.birthDate, null); assert.equal(s.profile.ageDate, await a.page.evaluate(() => today()));
  assert.deepEqual(s.goals, DEFAULT_GOALS, "пока окно открыто — цели не изменились");
  assert.equal(s.goalHistory.length, 1);
  await a.page.click("#norms1615 [data-pick=keep]");
  s = await stored(a.page);
  assert.deepEqual(s.goals, DEFAULT_GOALS, "«Залишити поточні» — цели те же");
  assert.equal(s.goalHistory.length, 1);
  assert.equal(await heading(a), "Профіль");
  assert.ok(await a.page.isVisible("text=Застосувати ці норми"));
  await a.page.click("text=Застосувати ці норми");
  await a.page.click("#norms1615 [data-pick=apply]");
  s = await stored(a.page);
  const today = await a.page.evaluate(() => today());
  assert.deepEqual(s.goals, { k: 2760, p: 128, f: 77, c: 389, w: 2400, target: 89 });
  assert.deepEqual(s.goalHistory.at(-1), { from: today, k: 2760, p: 128, f: 77, c: 389, w: 2400, target: 89, source: "profile", maintenance: 2760 });
  assert.ok(await a.page.isVisible("text=Ці норми вже застосовано."));
  assert.equal(await a.page.evaluate(() => { setTab(0); return document.querySelector("#view .muted").textContent; }), "Ціль: 2760 ккал · Залишилось 2760");
  assert.deepEqual(a.errors, []);
  await a.close();
});

test("«Пропустити»: профиль null, цели по умолчанию; кабинет предлагает «Заповни профіль»", async () => {
  const a = await openApp(browser);
  await a.page.click("text=Пропустити, налаштую пізніше");
  assert.equal(await heading(a), "Твій день");
  assert.equal((await stored(a.page)).profile, null);
  await a.page.evaluate(() => setTab(3));
  assert.match(await a.page.textContent(".account163"), /ПрофільЗаповни профіль/);
  await a.page.click(".account163 >> text=Профіль");
  assert.equal(await heading(a), "Профіль");
  assert.ok(await a.page.isVisible("h3:has-text('Заповни профіль')"));
  await a.close();
});

test("недопустимые значения: понятное сообщение по-украински, ничего не сохраняется", async () => {
  const a = await openApp(browser, { seed: V3 });
  await a.page.evaluate(() => { setTab(3); openCabinet163("profile"); });
  await fillProfile(a.page, { ...MAN, height: 250, weight: 20 });
  await save(a.page);
  assert.equal(await a.page.textContent("#profileMsg1615"), "Зріст має бути від 120 до 230 см. Поточна вага має бути від 30 до 300 кг.");
  await fillProfile(a.page, { ...MAN, age: 120 });
  await save(a.page);
  assert.equal(await a.page.textContent("#profileMsg1615"), "Вкажи вік від 1 до 100 років (цілим числом) або дату народження.");
  await fillProfile(a.page, { ...MAN, age: "", sex: "" });
  await save(a.page);
  assert.match(await a.page.textContent("#profileMsg1615"), /^Обери стать\. Вкажи вік/);
  assert.equal((await stored(a.page)).profile, null);
  assert.equal(await a.page.$("#norms1615"), null);
  await a.close();
});

test("возраст: до 14 — без норм с сообщением; 14–17 — «Схуднення» и «Сушка» скрыты, пометка", async () => {
  const a = await openApp(browser, { seed: V3 });
  await a.page.evaluate(() => { setTab(3); openCabinet163("profile"); });
  const year = Number((await a.page.evaluate(() => today())).slice(0, 4));
  await fillProfile(a.page, { ...MAN, age: "", birthDate: `${year - 15}-01-01`, goal: "maintain" });
  assert.equal(await a.page.isVisible("#teen1615"), true);
  const hidden = await a.page.$$eval("#profile1615 [name=goal] option", o => o.filter(x => x.hidden).map(x => x.value));
  assert.deepEqual(hidden, ["loss", "cut"]);
  await save(a.page);
  await a.page.waitForSelector("#norms1615");
  assert.ok((await a.page.textContent("#norms1615")).includes("Для підлітків 14–17 років розрахунок орієнтовний."));
  await a.page.click("#norms1615 [data-pick=keep]");
  // 13 years: saved, but no norms and no window
  await fillProfile(a.page, { age: 13, birthDate: "" });
  await save(a.page);
  assert.equal(await a.page.$("#norms1615"), null);
  assert.ok((await a.page.textContent("#view")).includes("PROTOCOL не підходить для дітей до 14 років, тому норми не розраховуються. Щодо харчування порадься з батьками або лікарем."));
  assert.equal((await stored(a.page)).profile.age, 13);
  assert.deepEqual((await stored(a.page)).goals, V3.goals, "цели не менялись");
  // 18 years: all four goals
  await fillProfile(a.page, { age: 18 });
  assert.deepEqual(await a.page.$$eval("#profile1615 [name=goal] option", o => o.filter(x => x.hidden).map(x => x.value)), []);
  assert.equal(await a.page.isVisible("#teen1615"), false);
  assert.deepEqual(a.errors, []);
  await a.close();
});

test("«Щоденні цілі»: несогласованные калории — предупреждение; «Скасувати» не сохраняет, запись «manual» с сегодняшнего дня", async () => {
  const a = await openApp(browser, { seed: V3, confirm: false });
  const start = await stored(a.page); // V3 data after the 1.16.18 migration (only `source` is added)
  await a.page.evaluate(() => { setTab(3); openCabinet163("goals"); });
  await a.page.fill("#goals [name=k]", "3000");
  await a.page.click("#goals button.primary");
  assert.deepEqual(a.dialogs, ["confirm: Калорії не збігаються з БЖВ: білки, жири й вуглеводи дають 2110 ккал, а вказано 3000 ккал. Зберегти все одно?"]);
  assert.deepEqual(await stored(a.page), start, "отказ — ничего не сохранено");
  await a.page.fill("#goals [name=k]", "2110");
  await a.page.click("#goals button.primary");
  assert.equal(a.dialogs.length, 1, "согласованные цели — без вопроса");
  const s = await stored(a.page), today = await a.page.evaluate(() => today());
  assert.deepEqual(s.goalHistory, [V3.goalHistory[0], { from: today, ...V3.goals, k: 2110, source: "manual" }]);
  assert.equal(s.goals.k, 2110);
  await a.close();
});

test("цели на дату: прошлые дни показывают свои цели после смены, итоги не меняются", async () => {
  const a = await openApp(browser, { seed: V3 });
  const before = await a.page.evaluate(() => ["2026-12-01", "2026-12-02"].map(d => { changeDate(d); setTab(0); return document.getElementById("view").textContent; }));
  await a.page.evaluate(() => { setTab(3); openCabinet163("goals"); });
  for (const [k, v] of Object.entries({ k: 1850, p: 96, f: 51, c: 252, w: 1800, target: 60 })) await a.page.fill(`#goals [name=${k}]`, String(v));
  await a.page.click("#goals button.primary");
  const after = await a.page.evaluate(() => ["2026-12-01", "2026-12-02"].map(d => { changeDate(d); setTab(0); return document.getElementById("view").textContent; }));
  assert.deepEqual(after, before, "Головна прошлых дней — те же цели и итоги");
  assert.match(before[0], /Ціль: 2100 ккал/);
  const now = await a.page.evaluate(() => { changeDate(today()); setTab(0); const h = document.getElementById("view").textContent; setTab(1); return [h, document.getElementById("view").textContent]; });
  assert.match(now[0], /Ціль: 1850 ккал/); assert.match(now[0], /0 \/ 96 г/); assert.match(now[0], /0 \/ 1800 мл/);
  assert.match(now[1], /Калорії0 \/ 1850 ккал/);
  const past = await a.page.evaluate(() => { changeDate("2026-12-01"); setTab(1); return document.getElementById("view").textContent; });
  assert.match(past, /Калорії656\.9 \/ 2100 ккал/);
  assert.deepEqual(a.errors, []);
  await a.close();
});

test("новый вес в «Прогресі»: предложение «Оновити вагу в профілі?», нормы — только после «Застосувати»", async () => {
  const profile = { sex: "m", birthDate: null, age: 30, ageDate: "2026-12-01", height: 180, weight: 80, target: null, activity: 3, goal: "maintain" };
  const a = await openApp(browser, { seed: { ...V3, profile } });
  await a.page.evaluate(() => { changeDate(today()); setTab(3); openCabinet163("progress"); });
  await a.page.fill("#weight [name=weight]", "90");
  await a.page.click("#weight button.primary");
  assert.deepEqual(a.dialogs, ["confirm: Оновити вагу в профілі? Було 80 кг, стало 90 кг."]);
  await a.page.waitForSelector("#norms1615");
  let s = await stored(a.page);
  assert.equal(s.profile.weight, 90);
  assert.deepEqual(s.goals, V3.goals, "норми не застосовано автоматично");
  assert.match(await a.page.textContent("#norms1615"), /Нові норми2910 ккал · Б 130 \/ Ж 81 \/ В 415 г · вода 2700 мл/);
  await a.page.click("#norms1615 [data-pick=apply]");
  s = await stored(a.page);
  assert.equal(s.goals.k, 2910); // 10 × 90 + 6,25 × 180 − 5 × 30 + 5 = 1880; × 1,55 = 2914 → 2910
  assert.equal(s.goalHistory.at(-1).source, "profile");
  assert.equal(s.goals.target, 89, "целевой вес профиля не указан — остаётся текущий");
  await a.close();
});

test("вес за прошлый день (есть более поздний) — профиль не предлагается обновить", async () => {
  const profile = { sex: "f", birthDate: "1990-05-05", age: null, ageDate: null, height: 165, weight: 60, target: 58, activity: 2, goal: "loss" };
  const a = await openApp(browser, { seed: { ...V3, profile } });
  await a.page.evaluate(() => { changeDate("2026-12-02"); setTab(3); openCabinet163("progress"); });
  await a.page.fill("#weight [name=weight]", "61");
  await a.page.click("#weight button.primary");
  assert.deepEqual(a.dialogs, [], "2026-12-03 уже есть вес 82 — это не текущий вес");
  assert.equal((await stored(a.page)).profile.weight, 60);
  await a.close();
});

test("профиль: дата рождения хранится, возраст — нет; поля открываются снова как сохранены", async () => {
  const a = await openApp(browser, { seed: V3 });
  await a.page.evaluate(() => { setTab(3); openCabinet163("profile"); });
  await fillProfile(a.page, { sex: "f", birthDate: "1995-03-10", height: 168, weight: 64.5, target: 60, activity: 4, goal: "cut" });
  await save(a.page);
  await a.page.waitForSelector("#norms1615");
  await a.page.click("#norms1615 [data-pick=keep]");
  const s = await stored(a.page);
  assert.deepEqual(s.profile, { sex: "f", birthDate: "1995-03-10", age: null, ageDate: null, height: 168, weight: 64.5, target: 60, activity: 4, goal: "cut" });
  const values = await a.page.$$eval("#profile1615 input, #profile1615 select", els => els.map(e => e.value));
  assert.deepEqual(values, ["f", "1995-03-10", "", "168", "64.5", "60", "4", "cut"]);
  await a.page.evaluate(() => setTab(3));
  assert.match(await a.page.textContent(".account163"), /ПрофільСушка · \d+ р\. · 64\.5 кг/);
  await a.close();
});
