// Source of the numbers on the screens (1.16.18): every way of adding food stores where its numbers came
// from; a manual change of the numbers makes the entry «вручну» and keeps the earlier source in «було»;
// a dish of parts takes the least reliable source; an AI re-estimate never replaces manual values without
// a question; «Підсумок дня» shows the AI calories only when there are AI entries; export, import and the
// 3 → 4 migration on 70 days. Synthetic data only; the server, the AI and Open Food Facts are fakes.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { launch, openApp, stored, storageKeys } from "./helpers/app.mjs";
import { Calc } from "./helpers/calc.mjs";
import { V3 } from "./helpers/fixtures.mjs";

const S = (type, extra = {}) => ({ type, confirmed: false, edited: false, ...extra });
const KEYS = ["k", "p", "f", "c"];
const f = Calc.round1;
// 1×1 PNG: the label photo (the fake AI answers without looking at it)
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");
const LABEL = { name: "Йогурт тест", basis: "100g", k: 60, p: 5, f: 1.5, c: 7 };
const DISH = { name: "Плов тест", percent: 100, note: "Тестова оцінка.", items: [{ name: "Рис", grams: 200, k: 130, p: 2.7, f: 0.3, c: 28 }, { name: "Курка", grams: 100, k: 165, p: 31, f: 3.6, c: 0 }] };
const OFF = { status: 1, product: { product_name: "Сир тест", nutriments: { "energy-kcal_100g": 200, proteins_100g: 18, fat_100g: 9, carbohydrates_100g: 3 } } };
const SETTINGS = { "protocol-push-settings": JSON.stringify({ token: "test-token-not-real", enabled: false }) };

let browser;
before(async () => { browser = await launch(); });
after(async () => { await browser.close(); });

// One app with fake answers: /analyze-label, /analyze-dish (changeable per test) and Open Food Facts.
async function open(opts = {}) {
  const calls = [];
  const fake = { dish: DISH };
  const a = await openApp(browser, {
    extraStorage: SETTINGS, ...opts,
    push: async (method, path, body) => {
      calls.push(path);
      if (path.startsWith("/analyze-label")) return { json: { label: LABEL } };
      if (path.startsWith("/analyze-dish")) return { json: { dish: fake.dish } };
      return path === "/" ? { json: { version: "2.3.3" } } : { status: 404 };
    }
  });
  await a.ctx.route("https://world.openfoodfacts.org/**", route => route.fulfill({ status: 200, contentType: "application/json", headers: { "Access-Control-Allow-Origin": "*" }, body: JSON.stringify(OFF) }));
  if (await a.page.locator("text=Пропустити, налаштую пізніше").count()) await a.page.click("text=Пропустити, налаштую пізніше");
  return Object.assign(a, { calls, fake });
}
const food = a => a.page.evaluate(() => JSON.parse(JSON.stringify(day().food)));
const last = async a => (await food(a)).at(-1);
const sourceLine = a => a.page.evaluate(() => { const el = $("source1618"); return el && !el.hidden ? el.textContent : null; });
async function fillForm(a, x) {
  const form = a.page.locator("#food");
  if (x.name !== undefined) await form.locator("[name=name]").fill(x.name);
  if (x.mode) await form.locator("[name=mode]").selectOption(x.mode);
  if (x.grams !== undefined) await form.locator("[name=grams]").fill(String(x.grams));
  for (const k of KEYS) if (x[k] !== undefined) await form.locator(`[name=${k}]`).fill(String(x[k]));
}
const submit = a => a.page.locator("#food button.primary").click();
const edit = (a, i) => a.page.evaluate(i => { setTab(1); loadDiary13(i, true); }, i);
const index = async a => (await food(a)).length - 1;

test("форма вручну: тип «вручну»; правка цифр — «змінено вручну», прежний источник в «було»; без правки источник тот же", async () => {
  const a = await open();
  await a.page.evaluate(() => { setTab(6); chooseCalc19("manual"); });
  assert.equal(await sourceLine(a), null, "в пустой форме строки «Джерело» нет");
  await fillForm(a, { name: "Каша тест", mode: "100", grams: 200, k: 100, p: 3, f: 2, c: 18 });
  await submit(a);
  assert.deepEqual((await last(a)).source, S("manual"));
  const i = await index(a);
  await edit(a, i);
  assert.equal(await sourceLine(a), "Джерело: введено вручну", "карточка записи");
  await fillForm(a, { grams: 250 });
  assert.equal(await sourceLine(a), "Джерело: введено вручну", "количество — не цифры КБЖВ");
  await submit(a);
  assert.deepEqual((await food(a))[i].source, S("manual"), "сохранение без правки цифр");
  await edit(a, i);
  await fillForm(a, { k: 110 });
  assert.equal(await sourceLine(a), "Джерело: змінено вручну · було: введено вручну");
  await submit(a);
  const e = (await food(a))[i];
  assert.deepEqual(e.source, S("manual", { edited: true, was: S("manual") }));
  assert.equal(e.k, 275, "цифры записи — как ввёл пользователь");
  assert.deepEqual(a.errors, []);
  await a.close();
});

test("этикетка: после «Ти перевірив усі значення?» — «етикетка, підтверджено»; правка цифр потом — «вручну», було етикетка", async () => {
  const a = await open();
  await a.page.evaluate(() => { setTab(6); chooseCalc19("photo"); });
  await a.page.setInputFiles("#labelPhoto", { name: "label.png", mimeType: "image/png", buffer: PNG });
  await a.page.waitForFunction(() => $("ocrStatus").textContent.startsWith("Дані з етикетки"));
  assert.equal(await sourceLine(a), "Джерело: етикетка · перевір значення");
  await fillForm(a, { grams: 150, f: 1.6 }); // correcting a value while checking the label keeps it a label
  await submit(a);
  assert.ok(a.dialogs.includes("confirm: Ти перевірив усі значення КБЖВ за етикеткою та фактичну кількість?"));
  const e = await last(a), i = await index(a);
  assert.deepEqual(e.source, S("label", { confirmed: true }));
  assert.deepEqual(KEYS.map(k => e[k]), KEYS.map(k => Calc.scale({ ...LABEL, f: 1.6 }, 150)[k]));
  await edit(a, i);
  assert.equal(await sourceLine(a), "Джерело: етикетка · ✓ підтверджено");
  await fillForm(a, { p: 6 });
  await submit(a);
  assert.deepEqual((await food(a))[i].source, S("manual", { edited: true, was: S("label", { confirmed: true }) }));
  assert.deepEqual(a.errors, []);
  await a.close();
});

test("штрихкод (Open Food Facts): «база»; если цифры поменять до сохранения — «вручну», було база", async () => {
  const a = await open();
  for (const change of [false, true]) {
    await a.page.evaluate(() => { setTab(6); chooseCalc19("barcode"); });
    await a.page.fill("#barcode", "4820000000001");
    await a.page.click("#barcodeLookup");
    await a.page.waitForFunction(() => $("barcodeStatus").textContent.startsWith("Знайдено"));
    assert.equal(await sourceLine(a), "Джерело: база Open Food Facts");
    await fillForm(a, { grams: 50, ...(change ? { k: 210 } : {}) });
    await submit(a);
    const e = await last(a);
    assert.deepEqual(e.source, change ? S("manual", { edited: true, was: S("base", { ref: "off" }) }) : S("base", { ref: "off" }));
  }
  assert.deepEqual(a.errors, []);
  await a.close();
});

test("встроенная база и сохранённый продукт: источник берётся у продукта; «Нещодавні» тоже", async () => {
  const a = await open();
  await a.page.evaluate(() => { setTab(6); chooseCalc19("saved"); });
  const i = await a.page.evaluate(() => catalog().findIndex(x => x.name.startsWith("Банан")));
  await a.page.selectOption("#preset", String(i));
  assert.equal(await sourceLine(a), "Джерело: вбудована база продуктів");
  await fillForm(a, { grams: 120 });
  await a.page.locator("#food [name=remember]").check();
  await submit(a);
  assert.deepEqual((await last(a)).source, S("base", { ref: "builtin" }));
  assert.deepEqual((await stored(a.page)).foods.at(-1).source, S("base", { ref: "builtin" }), "сохранённый продукт помнит источник");
  await a.page.evaluate(() => { setTab(6); loadDiary13(0, false); }); // «Нещодавні продукти», the newest
  assert.equal(await sourceLine(a), "Джерело: вбудована база продуктів");
  await submit(a);
  assert.deepEqual((await last(a)).source, S("base", { ref: "builtin" }));
  assert.deepEqual(a.errors, []);
  await a.close();
});

async function aiDish(a, text = "Плов") {
  await a.page.evaluate(() => { setTab(6); chooseCalc19("plate"); });
  await a.page.locator("#text15").fill(text);
  await a.page.locator("#analyze15").click();
  await a.page.locator("#result15").waitFor({ state: "visible" });
}

test("фото/опис страви: оценка ИИ — «ШІ» (≈ в списке остаётся); меню сети из поиска — «офіційні дані мережі» со ссылками", async () => {
  const a = await open();
  await aiDish(a);
  await a.page.locator("#save15").click();
  let e = await last(a);
  assert.deepEqual(e.source, S("ai"));
  assert.deepEqual(e.ingredients.map(x => x.source), [S("ai"), S("ai")]);
  assert.equal(e.estimated, true); assert.equal(e.nutritionSource, "ai", "старые поля сохраняются как раньше");
  const diary = await a.page.evaluate(() => { setTab(1); return [...document.querySelectorAll(".entry167")].map(x => x.textContent).find(t => t.startsWith("Плов тест")); });
  assert.match(diary, /^Плов тест≈ 300 г · /, "в списке — прежняя пометка ≈, без новой строки");
  await edit(a, await index(a));
  assert.equal(await sourceLine(a), "Джерело: оцінка ШІ");

  a.fake.dish = { ...DISH, name: "Бургер тест", menuMatch: true, links: ["https://example.com/menu"] };
  await aiDish(a, "Бургер у мережі");
  await a.page.locator("#save15").click();
  e = await last(a);
  assert.deepEqual(e.source, S("chain", { ref: "web", links: ["https://example.com/menu"] }));
  assert.deepEqual(e.ingredients[0].source, S("chain", { ref: "web" }));
  assert.equal(e.estimated, false);
  await edit(a, await index(a));
  assert.equal(await sourceLine(a), "Джерело: офіційні дані мережі (знайдено в інтернеті, перевір джерело)");
  assert.deepEqual(a.errors, []);
  await a.close();
});

test("ручная правка оценки ИИ: повтор оценки и уточнение спрашивают, что ручные значения будут заменены; «Скасувати» ничего не меняет", async () => {
  const a = await open({ confirm: false });
  await aiDish(a);
  const row = a.page.locator("#rows15 [data-field=grams]").first();
  await row.fill("250");
  assert.equal(await a.page.locator("#origin1610").textContent(), "Змінено вручну");
  const before = a.calls.filter(p => p.startsWith("/analyze-dish")).length;
  await a.page.locator("#analyze15").click();
  assert.equal(a.dialogs.at(-1), "confirm: Замінити поточну оцінку й правки новим платним аналізом? Значення, змінені вручну, буде замінено.");
  await a.page.locator("#reply16").fill("без олії");
  await a.page.locator("#send16").click();
  assert.equal(a.dialogs.at(-1), "confirm: Уточнення перерахує склад. Значення, змінені вручну, буде замінено. Продовжити?");
  assert.equal(a.calls.filter(p => p.startsWith("/analyze-dish")).length, before, "запрос к ИИ не отправлен");
  assert.equal(await row.inputValue(), "250", "ручное значение на месте");
  await a.page.locator("#reply16").fill("");
  await a.page.locator("#save15").click();
  const e = await last(a);
  assert.deepEqual(e.source, S("manual", { edited: true, was: S("ai") }));
  assert.equal(e.grams, 350);
  assert.deepEqual(a.errors, []);
  await a.close();
});

test("ИИ без ручных правок: вопрос о повторной оценке прежний, без лишнего текста", async () => {
  const a = await open({ confirm: false });
  await aiDish(a);
  await a.page.locator("#analyze15").click();
  assert.equal(a.dialogs.at(-1), "confirm: Замінити поточну оцінку й правки новим платним аналізом?");
  await a.close();
});

test("конструктор: у ингредиентов свой источник, блюдо — самый ненадёжный; рецепт в «Мої продукти» тоже", async () => {
  const a = await open();
  await a.page.evaluate(() => { setTab(6); chooseCalc19("dish"); });
  await a.page.locator("#dishForm [name=dishName]").fill("Гречка тест");
  const i = await a.page.evaluate(() => catalog().filter(x => x.mode === "100").findIndex(x => x.name.startsWith("Гречка")));
  await a.page.selectOption("#dishPreset", String(i));
  await a.page.locator("#ingGrams").fill("60");
  await a.page.getByRole("button", { name: "+ Додати інгредієнт" }).click();
  await a.page.selectOption("#dishPreset", String(i));
  await a.page.locator("#ingName").fill("Гречка змінена");
  await a.page.locator("#ingk").fill("350");
  await a.page.locator("#ingGrams").fill("10");
  await a.page.getByRole("button", { name: "+ Додати інгредієнт" }).click();
  await a.page.locator("#ingName").fill("Олія");
  for (const [k, v] of Object.entries({ k: 884, p: 0, f: 100, c: 0 })) await a.page.locator("#ing" + k).fill(String(v));
  await a.page.locator("#ingGrams").fill("5");
  await a.page.getByRole("button", { name: "+ Додати інгредієнт" }).click();
  await a.page.locator("#dishForm [name=rememberDish]").check();
  await a.page.locator("#dishForm button.primary").click();
  const e = await last(a);
  assert.deepEqual(e.ingredients.map(x => x.source), [S("base", { ref: "builtin" }), S("manual", { edited: true, was: S("base", { ref: "builtin" }) }), S("manual")]);
  assert.deepEqual(e.source, S("manual", { ref: "parts" }));
  assert.deepEqual((await stored(a.page)).foods.at(-1).source, S("manual", { ref: "parts" }));
  assert.deepEqual(a.errors, []);
  await a.close();
});

test("рецепт: ингредиенты, внесённые вручную и по штрихкоду, — каждый со своим источником; блюдо — худший", async () => {
  const a = await open();
  await a.page.evaluate(() => { setTab(5); openRecipe18(1); });
  await a.page.evaluate(() => scanIngredient18(0));
  await fillForm(a, { k: 77, p: 2, f: 0.1, c: 17.5 });
  await submit(a);
  await a.page.evaluate(() => scanIngredient18(1));
  await a.page.fill("#barcode", "4820000000001");
  await a.page.click("#barcodeLookup");
  await a.page.waitForFunction(() => $("barcodeStatus").textContent.startsWith("Знайдено"));
  await fillForm(a, { grams: 350 });
  await submit(a);
  assert.deepEqual(await a.page.evaluate(() => ingredients.map(x => x.source)), [S("manual"), S("base", { ref: "off" })]);
  await a.page.locator("#dishForm [name=portion]").fill("250");
  await a.page.locator("#dishForm button.primary").click();
  assert.deepEqual((await last(a)).source, S("manual", { ref: "parts" }));
  assert.deepEqual(a.errors, []);
  await a.close();
});

const day = (food) => ({ food, water: 0, done: [], weight: null });
const E = (name, k, source, extra = {}) => ({ name, meal: "Обід", k, p: 1, f: 1, c: 1, grams: 100, unit: "g", source, ...extra });

test("объединение в блюдо: худший источник частей (есть ИИ — всё блюдо «ШІ»); части и «Обране» сохраняют свои", async () => {
  const data = structuredClone(V3);
  Object.assign(data, { schemaVersion: 4, days: {} });
  const a = await open({ seed: data });
  await a.page.evaluate(food => { day().food = food; save(); render(); }, [E("Сир", 120, S("label", { confirmed: true })), E("Соус", 80.05, S("ai"), { estimated: true })]);
  await a.page.evaluate(() => { setTab(1); });
  const meal = a.page.locator(".meal167", { hasText: "Обід" });
  await meal.locator(".mealHead167").click();
  await meal.locator("button.merge168").click();
  const form = a.page.locator("form.choose168");
  for (const n of ["Сир", "Соус"]) await form.locator("label", { hasText: n }).locator("input").check();
  await form.locator("[name=title168]").fill("Сир із соусом");
  await form.locator("button[type=submit]").click();
  const g = await last(a);
  assert.deepEqual(g.source, S("ai", { ref: "parts" }));
  assert.deepEqual(g.parts168.map(p => p.source), [S("label", { confirmed: true }), S("ai")]);
  const card = await a.page.evaluate(() => { setTab(1); const d = document.querySelector(".parts168"); d.open = true; return d.querySelector(".source1618").textContent; });
  assert.equal(card, "Джерело: оцінка ШІ · за найменш надійним складником");
  await a.page.evaluate(() => { favorite16(0); addFav16(state.favorites.length - 1, { elements: { meal: { value: "Вечеря" } } }); });
  assert.deepEqual((await last(a)).source, S("ai", { ref: "parts" }), "из «Обране» — тот же источник");
  await a.page.evaluate(() => { day().food.pop(); save(); split168(0); });
  assert.deepEqual((await food(a)).map(x => x.source), [S("label", { confirmed: true }), S("ai")], "роз’єднати: у частей свои источники");
  assert.deepEqual(a.errors, []);
  await a.close();
});

const summary = a => a.page.evaluate(() => { setTab(1); summaryOpen = true; render(); const t = $("view").querySelector("section:nth-of-type(2)").textContent; summaryOpen = false; render(); return t; });

test("«Підсумок дня»: строка «з них за оцінкою ШІ» только при оценках ИИ; блюдо из частей — по частям", async () => {
  const data = structuredClone(V3);
  Object.assign(data, { schemaVersion: 4, days: {} });
  const a = await open({ seed: data });
  await a.page.evaluate(food => { day().food = food; save(); }, [E("Сир", 120, S("label", { confirmed: true })), E("Хліб", 250, S("base", { ref: "builtin" }))]);
  assert.doesNotMatch(await summary(a), /ШІ/, "без оценок ИИ строки нет");
  await a.page.evaluate(food => { day().food.push(...food); save(); }, [E("Соус", 80.05, S("ai"), { estimated: true }),
    { name: "Салат", meal: "Обід", mode: "portion", k: 300, p: 2, f: 2, c: 2, source: S("ai", { ref: "parts" }), parts168: [E("Овочі", 100, S("ai")), E("Олія", 200, S("manual"))] }]);
  const t = await summary(a);
  assert.match(t, /^Підсумок дня ▴\d{4}-\d\d-\d\d750\.1 ккалз них за оцінкою ШІ: 180\.1 ккал/);
  assert.deepEqual(a.errors, []);
  await a.close();
});

test("экспорт содержит источники; импорт: недопустимый источник — отказ, данные не меняются; старый файл — без ошибок", async () => {
  const a = await open({ seed: V3 });
  await a.page.evaluate(() => { setTab(3); openCabinet163("data"); });
  const [dl] = await Promise.all([a.page.waitForEvent("download"), a.page.click("text=Експортувати дані")]);
  const data = JSON.parse(await (await import("node:fs/promises")).readFile(await dl.path(), "utf8"));
  assert.equal(data.schemaVersion, 4);
  assert.deepEqual(data.days["2026-12-01"].food[0].source, S("unknown"));
  const before = await stored(a.page);
  const importFile = async content => {
    await a.page.evaluate(() => { setTab(3); openCabinet163("data"); });
    const n = a.dialogs.length;
    await a.page.setInputFiles("#import", { name: "backup.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(content)) });
    for (let i = 0; i < 50 && a.dialogs.length === n; i++) await a.page.waitForTimeout(20);
    return a.dialogs.slice(n);
  };
  for (const bad of [{ type: "magic", confirmed: false, edited: false }, { type: "ai" }, { type: "ai", confirmed: "так", edited: false }, { ...S("chain"), links: "https://x" }]) {
    const file = structuredClone(data); file.days["2026-12-01"].food[0].source = bad;
    assert.deepEqual(await importFile(file), ["alert: Некоректний файл резервної копії."], JSON.stringify(bad));
  }
  const part = structuredClone(data); part.days["2026-12-01"].food[3].parts168[0].source = { type: "x" };
  assert.deepEqual(await importFile(part), ["alert: Некоректний файл резервної копії."], "источник части блюда");
  const fav = structuredClone(data); fav.favorites[0].source = { type: "x" };
  assert.deepEqual(await importFile(fav), ["alert: Некоректний файл резервної копії."], "источник в «Обране»");
  assert.deepEqual(await stored(a.page), before, "данные не изменились");
  const good = structuredClone(data); good.days["2026-12-01"].food[0].source = S("manual", { edited: true, was: S("label", { confirmed: true }) });
  assert.deepEqual(await importFile(good), ["confirm: Замінити всі поточні дані резервною копією?"]);
  assert.deepEqual((await stored(a.page)).days["2026-12-01"].food[0].source, good.days["2026-12-01"].food[0].source);
  assert.deepEqual(a.errors, []);
  await a.close();
});

// ---- Migration 3 → 4 on a long synthetic history (70 days).
function history70() {
  let s = 20261221; const r = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
  const val = (max, dp) => Number((r() * max).toFixed(dp));
  const want = new Map(); // entry name → expected source
  let id = 0;
  const one = meal => {
    const kind = Math.floor(r() * 9), name = "Запис " + (++id);
    const e = { name, meal, k: val(700, 2), p: val(40, 2), f: val(30, 2), c: val(80, 2), grams: val(400, 1) || 50, unit: "g" };
    e.per100 = Object.fromEntries(KEYS.map(k => [k, e[k] * 100 / e.grams])); e.per100Auto = true;
    const ing = () => [{ name: "Інгр. А", unit: "g", grams: 100, k: 100, p: 1, f: 1, c: 1 }, { name: "Інгр. Б", unit: "g", grams: 50, k: 50, p: 2, f: 2, c: 2 }];
    const links = ["https://example.com/menu/" + id];
    const ai = src => ({ estimated: !["web", "menu"].includes(src), nutritionSource: src, menuLinks: src === "web" ? links : [], ingredients: ing(), yield: 150 });
    let source = S("unknown"), ingSource = null;
    if (kind === 1) { Object.assign(e, { estimated: true }); source = S("ai"); }                                   // AI estimate before nutritionSource
    if (kind === 2) { Object.assign(e, ai("ai")); source = S("ai"); ingSource = S("ai"); }
    if (kind === 3) { Object.assign(e, ai("web")); source = S("chain", { ref: "web", links }); ingSource = S("chain", { ref: "web" }); }
    if (kind === 4) { Object.assign(e, ai("menu")); source = S("chain", { ref: "menu" }); ingSource = S("chain", { ref: "menu" }); }
    if (kind === 5) { Object.assign(e, ai("manual")); source = S("manual", { edited: true, was: S("unknown") }); ingSource = S("manual", { edited: true, was: S("unknown") }); }
    if (kind === 6) { Object.assign(e, { ingredients: ing(), yield: 150 }); ingSource = S("unknown"); }              // constructor dish
    if (kind === 7) {                                                                                             // dish of parts
      const a = { ...one(meal) }, b = { ...one(meal) };
      const t = Object.fromEntries(KEYS.map(k => [k, Number((a[k] + b[k]).toFixed(2))]));
      const g = { name, meal, mode: "portion", estimated: !!(a.estimated || b.estimated), parts168: [a, b], ...t };
      const order = ["label", "chain", "base", "manual", "ai", "unknown"];
      const worst = [want.get(a.name), want.get(b.name)].map(x => x.source.type).reduce((x, y) => order.indexOf(y) > order.indexOf(x) ? y : x);
      want.set(name, { source: S(worst, { ref: "parts" }), ingSource: null });
      return g;
    }
    want.set(name, { source, ingSource });
    return e;
  };
  const x = structuredClone(V3);
  x.days = {};
  for (let i = 0; i < 70; i++) {
    const d = new Date(Date.UTC(2026, 6, 1 + i)).toISOString().slice(0, 10);
    x.days[d] = { food: Array.from({ length: 1 + Math.floor(r() * 7) }, () => one(["Сніданок", "Обід", "Вечеря", "Перекус"][Math.floor(r() * 4)])), water: 250, done: [], weight: null };
  }
  x.favorites = [one("Обід"), one("Обід"), one("Обід")];
  x.foods = [one("Обід"), one("Обід")];
  return { data: JSON.parse(JSON.stringify(x)), want };
}

test("миграция 3 → 4 на 70 днях: цифры и итоги не меняются, источники старых записей перенесены, «невідомо» где неизвестно", async () => {
  const { data, want } = history70();
  const raw = JSON.stringify(data);
  const a = await openApp(browser, { seed: raw });
  const r = await a.page.evaluate(raw => {
    const before = JSON.parse(raw), after = JSON.parse(localStorage.getItem("protocol-v1"));
    const strip = v => JSON.stringify(v, (k, x) => k === "source" ? undefined : x);
    const dayTotals = x => Object.fromEntries(Object.entries(x.days).map(([d, v]) => [d, JSON.stringify(sum16(v.food))]));
    const shown = Object.keys(after.days).map(d => { date = d; return JSON.stringify(totals()); });
    return { schema: after.schemaVersion, sameWithoutSource: strip(before) === strip({ ...after, schemaVersion: 3 }), before: dayTotals(before), after: dayTotals(after), shown,
      again: JSON.stringify(migrate1613(JSON.parse(JSON.stringify(after)))) === JSON.stringify(after), stored: after,
      premigrate: Object.keys(localStorage).filter(k => k.startsWith("protocol-v1-premigrate-")).map(k => localStorage.getItem(k)) };
  }, raw);
  assert.equal(r.schema, 4);
  assert.ok(r.sameWithoutSource, "кроме поля source и номера версии — всё как было (цифры, вес, per100, старые поля ИИ)");
  assert.deepEqual(r.after, r.before, "итоги всех дней");
  assert.deepEqual(r.shown, Object.values(r.before).map(t => { const { k, p, f, c } = JSON.parse(t); return JSON.stringify({ k, p, f, c }); }), "экраны показывают те же итоги");
  assert.ok(r.again, "повторный запуск ничего не меняет");
  assert.deepEqual(r.premigrate, [raw], "копия перед миграцией = исходная строка");
  const types = {};
  const check = e => {
    const w = want.get(e.name);
    if (!w) return;
    assert.deepEqual(e.source, w.source, e.name);
    types[e.source.type] = (types[e.source.type] || 0) + 1;
    for (const i of e.ingredients || []) assert.deepEqual(i.source, w.ingSource, e.name + " / " + i.name);
    for (const p of e.parts168 || []) check(p);
  };
  for (const d of Object.values(r.stored.days)) d.food.forEach(check);
  r.stored.favorites.forEach(check); r.stored.foods.forEach(check);
  for (const t of ["unknown", "ai", "chain", "manual"]) assert.ok(types[t] > 5, "есть записи типа " + t + ": " + JSON.stringify(types));
  assert.equal(types.label, undefined, "етикетка и база старым записям не придумываются");
  assert.equal(types.base, undefined);
  assert.deepEqual(a.errors, []);
  await a.close();
});

test("ширина 390 и 320: карточка записи, состав блюда и «Підсумок дня» без горизонтального переполнения", async () => {
  const data = structuredClone(V3);
  Object.assign(data, { schemaVersion: 4, days: {} });
  for (const width of [390, 320]) {
    const a = await open({ seed: data });
    await a.page.setViewportSize({ width, height: 844 });
    await a.page.evaluate(food => { day().food = food; save(); }, [E("Сир кисломолочний з довгою назвою", 120, S("manual", { edited: true, was: S("chain", { ref: "web", links: ["https://example.com/menu"] }) })),
      { name: "Салат", meal: "Обід", mode: "portion", k: 300, p: 2, f: 2, c: 2, source: S("ai", { ref: "parts" }), parts168: [E("Овочі", 100, S("ai")), E("Олія", 200, S("manual"))] }]);
    const over = () => a.page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    await edit(a, 0);
    assert.equal(await sourceLine(a), "Джерело: змінено вручну · було: офіційні дані мережі (знайдено в інтернеті, перевір джерело)");
    assert.equal(await over(), 0, width + ": карточка записи");
    await a.page.evaluate(() => { setTab(1); summaryOpen = true; render(); document.querySelectorAll(".mealList167").forEach(x => x.hidden = false); document.querySelectorAll("details").forEach(x => x.open = true); });
    assert.equal(await over(), 0, width + ": Харчування, состав блюда, Підсумок дня");
    assert.deepEqual(a.errors, []);
    await a.close();
  }
});
