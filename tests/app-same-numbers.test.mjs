// «Один продукт — одни цифры везде» (1.16.14). Each product goes through the real screens: the form,
// the diary (Щоденник), favourites (Обране), saved products, the recipe and the dish constructor,
// Підсумок дня and Головна. The expected numbers come from the calculation module itself, run in Node
// (tests/helpers/calc.mjs); the page must show and store exactly them everywhere. Synthetic data only;
// the AI answer is a fake of the server's /analyze-dish (no internet, no keys).
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { launch, openApp } from "./helpers/app.mjs";
import { Calc } from "./helpers/calc.mjs";

const KEYS = ["k", "p", "f", "c"];
const pick = x => Object.fromEntries(KEYS.map(k => [k, x[k]]));
const f = Calc.round1;
const macros = t => `${f(t.k)} ккал · Б ${f(t.p)} / Ж ${f(t.f)} / В ${f(t.c)} г`;
const close = (a, b, msg) => assert.ok(KEYS.every(k => Math.abs(a[k] - b[k]) < 1e-9), `${msg}: ${JSON.stringify(pick(a))} ≠ ${JSON.stringify(pick(b))}`);

const AI_DISH = { name: "Паста з соусом", percent: 50, note: "Тестова оцінка.", items: [
  { name: "Паста варена", grams: 200, k: 158, p: 5.8, f: 0.9, c: 30.9 },
  { name: "Соус томатний", grams: 70, k: 80, p: 1.5, f: 4, c: 9 }
] };

let browser, app, page;
before(async () => {
  browser = await launch();
  app = await openApp(browser, {
    extraStorage: { "protocol-push-settings": JSON.stringify({ token: "test-token-not-real", enabled: false }) },
    push: async (method, path) => path.startsWith("/analyze-dish") ? { json: { dish: AI_DISH } } : path === "/" ? { json: { version: "2.3.3" } } : { status: 404 }
  });
  page = app.page;
  await page.click("text=Пропустити, налаштую пізніше"); // clean install: onboarding (1.16.15)
});
after(async () => { assert.deepEqual(app.errors, []); await browser.close(); });

const food = () => page.evaluate(() => JSON.parse(JSON.stringify(day().food)));
const last = async () => (await food()).at(-1);
const tabText = (fn, arg) => page.evaluate(fn, arg);
const diaryText = () => tabText(() => { setTab(1); return $('view').textContent; });
const summaryText = () => tabText(() => { setTab(1); summaryOpen = true; render(); const t = $('view').querySelector('section:nth-of-type(2)').textContent; summaryOpen = false; render(); return t; });
const homeText = () => tabText(() => { setTab(0); return $('view').textContent; });

async function manual(x) {
  await page.evaluate(() => { setTab(6); chooseCalc19('manual'); });
  const form = page.locator("#food");
  await form.locator("[name=name]").fill(x.name);
  await form.locator("[name=meal]").selectOption(x.meal);
  await form.locator("[name=mode]").selectOption(x.mode);
  await form.locator("[name=unit]").selectOption(x.unit);
  await form.locator("[name=grams]").fill(String(x.grams));
  for (const k of KEYS) await form.locator(`[name=${k}]`).fill(String(x.values[k]));
  if (x.remember) await form.locator("[name=remember]").check();
  await form.locator("button.primary").click();
}
// The row of the last entry in Щоденник: ☆ puts it to Обране; then it is added back from there.
async function viaFavourite(index, amount) {
  await page.evaluate(i => { setTab(1); favorite16(i); setTab(7); }, index);
  const n = await page.evaluate(() => state.favorites.length - 1);
  const form = page.locator('form[aria-label="Додати з обраного"]').nth(n);
  const preview = await page.locator(`#favPreview${n}`).textContent();
  if (amount !== undefined) await form.locator("[name=amount]").fill(String(amount));
  const shown = await page.locator(`#favPreview${n}`).textContent();
  await form.locator("button[type=submit]").click();
  return { preview, shown, entry: await last() };
}
// Мої продукти → «До калькулятора» → the same amount → «Додати».
async function viaSaved(name, grams) {
  await page.evaluate(() => setTab(7));
  const i = await page.evaluate(n => state.foods.map(x => x.name).lastIndexOf(n), name);
  assert.ok(i >= 0, "saved: " + name);
  await page.locator("#view .item", { hasText: name }).getByRole("button", { name: "До калькулятора" }).last().click();
  const form = page.locator("#food");
  if (grams !== undefined) await form.locator("[name=grams]").fill(String(grams));
  const preview = await page.locator("#preview").textContent();
  await form.locator("button.primary").click();
  return { preview, entry: await last() };
}
// «Редагувати» → «Зберегти зміни» without changes.
async function editSave(index) {
  await page.evaluate(i => { setTab(1); loadDiary13(i, true); }, index);
  await page.locator("#food button.primary").click();
  return (await food())[index];
}

const SIMPLE = [
  { name: "Банан тест", meal: "Сніданок", mode: "100", unit: "g", grams: 7, values: { k: 89, p: 1.1, f: 0.3, c: 22.8 }, remember: true },
  { name: "Вівсянка тест", meal: "Сніданок", mode: "portion", unit: "g", grams: 80, values: { k: 300, p: 10, f: 6, c: 50 }, remember: true },
  { name: "Кефір тест", meal: "Перекус", mode: "100", unit: "ml", grams: 250, values: { k: 40, p: 2.4, f: 2, c: 3.2 }, remember: true },
  { name: "Огірок тест", meal: "Обід", mode: "100", unit: "g", grams: 150, values: { k: 15, p: 0.7, f: 0.1, c: 3.6 }, remember: true }, // 0.7 × 1.5 = 1.05 → 1.1
  { name: "Йогурт без ваги", meal: "Перекус", mode: "portion", unit: "g", grams: "", values: { k: 120.05, p: 5.05, f: 3.25, c: 14.15 }, remember: false }
];
const expectSimple = x => x.mode === "100" ? Calc.scale(x.values, x.grams) : pick(x.values);
const expected = new Map(); // name → numbers the whole app must show for it

for (const x of SIMPLE) {
  test(`${x.name}: форма → щоденник → обране → збережені → правка — одни и те же цифры`, async () => {
    const want = expectSimple(x);
    await manual(x);
    const e = await last();
    assert.equal(e.name, x.name);
    assert.deepEqual(pick(e), want, "запись в щоденнике");
    expected.set(x.name, want);
    const index = (await food()).length - 1;
    assert.ok((await diaryText()).includes(x.name + (x.grams ? `${f(x.grams)} ${x.unit === "ml" ? "мл" : "г"} · ` : "") + macros(want)), "строка щоденника");
    assert.ok((await summaryText()).includes(`${x.name} · ${x.grams ? `${f(x.grams)} ${x.unit === "ml" ? "мл" : "г"} · ` : ""}${macros(want)}`), "Підсумок дня");

    assert.deepEqual(pick(await editSave(index)), want, "сохранить — открыть — сохранить");

    const fav = await viaFavourite(index, x.grams || undefined);
    assert.equal(fav.preview, macros(want), "Обране: показ");
    assert.equal(fav.shown, macros(want), "Обране: та же кількість");
    assert.deepEqual(pick(fav.entry), want, "Обране → щоденник");
    if (x.grams) {
      const twice = await viaFavourite(index, x.grams * 2);
      close(twice.entry, Calc.scale(Object.fromEntries(KEYS.map(k => [k, want[k] * 2])), 100), "Обране, двойная порция");
      await page.evaluate(() => { day().food.pop(); save(); });
    }
    await page.evaluate(() => { day().food.pop(); state.favorites.pop(); save(); });

    if (x.remember) {
      const saved = await viaSaved(x.name, x.grams);
      close(saved.entry, want, "Мої продукти → щоденник");
      assert.equal(macros(saved.entry), macros(want));
      assert.ok(saved.preview.includes(macros(want)), "превью формы: " + saved.preview);
      await page.evaluate(() => { day().food.pop(); save(); });
    }
  });
}

test("блюдо из частей (Об’єднати у страву): итог = сумма частей везде, и после «Обране»", async () => {
  const parts = [
    { name: "Курка тест", meal: "Вечеря", mode: "100", unit: "g", grams: 120, values: { k: 165, p: 31, f: 3.6, c: 0 } },
    { name: "Рис тест", meal: "Вечеря", mode: "100", unit: "g", grams: 150, values: { k: 130, p: 2.7, f: 0.3, c: 28 } }
  ];
  for (const x of parts) await manual(x);
  const want = Calc.sum(parts.map(x => Calc.scale(x.values, x.grams)));
  await page.evaluate(() => { setTab(1); });
  const meal = page.locator(".meal167", { hasText: "Вечеря" });
  await meal.locator(".mealHead167").click();
  await meal.locator("button.merge168").click();
  const form = page.locator("form.choose168");
  for (const n of ["Курка тест", "Рис тест"]) await form.locator("label", { hasText: n }).locator("input").check();
  await form.locator("[name=title168]").fill("Курка з рисом");
  await form.locator("button[type=submit]").click();
  const all = await food(), index = all.findIndex(e => e.name === "Курка з рисом"), g = all[index];
  assert.deepEqual(pick(g), pick(want));
  assert.equal(g.grams, 270);
  expected.set("Курка з рисом", pick(want));
  assert.ok((await diaryText()).includes("Курка з рисом270 г · " + macros(want)));
  const fav = await viaFavourite(index, 540);
  close(fav.entry, Object.fromEntries(KEYS.map(k => [k, want[k] * 2])), "двойная порция блюда");
  close(Calc.sum(fav.entry.parts168), fav.entry, "части двойной порции = итог");
  assert.deepEqual(fav.entry.parts168.map(p => p.grams), [240, 300]);
  await page.evaluate(() => { day().food.pop(); state.favorites.pop(); save(); });
});

test("конструктор страви: готовий вага, порція, рецепт у базі → «Мої продукти» дают те же цифры", async () => {
  await page.evaluate(() => { setTab(6); chooseCalc19('dish'); });
  const form = page.locator("#dishForm");
  await form.locator("[name=dishName]").fill("Гречка з олією тест");
  await form.locator("[name=dishMeal]").selectOption("Обід");
  const ings = [{ name: "Гречка", grams: 60, k: 343, p: 13.3, f: 3.4, c: 71.5 }, { name: "Олія", grams: 5, k: 884, p: 0, f: 100, c: 0 }];
  for (const x of ings) {
    await page.locator("#ingName").fill(x.name);
    for (const k of KEYS) await page.locator("#ing" + k).fill(String(x[k]));
    await page.locator("#ingGrams").fill(String(x.grams));
    await page.getByRole("button", { name: "+ Додати інгредієнт" }).click();
  }
  await page.locator("#dishForm [name=yield]").fill("200");
  await page.locator("#dishForm [name=portion]").fill("150");
  await page.locator("#dishForm [name=rememberDish]").check();
  const total = Calc.sum(ings.map(x => Calc.portion({ ...x, unit: "g" })));
  const want = Calc.share(total, 200, 150).portion;
  assert.equal(await page.locator("#dishTotal").textContent(), `Уся страва: ${f(total.k)} ккал · Порція: ${f(want.k)} ккал · Б ${f(want.p)} / Ж ${f(want.f)} / В ${f(want.c)} г`);
  await page.locator("#dishForm button.primary").click();
  const e = await last();
  assert.deepEqual(pick(e), pick(want));
  assert.equal(e.grams, 150);
  expected.set("Гречка з олією тест", pick(want));
  const index = (await food()).length - 1;
  assert.deepEqual(pick(await editSave(index)), pick(want), "правка блюда не меняет цифры");
  const saved = await viaSaved("Гречка з олією тест", 150);
  close(saved.entry, want, "рецепт из базы, та же порция");
  await page.evaluate(() => { day().food.pop(); save(); });
  const fav = await viaFavourite(index, 150);
  assert.deepEqual(pick(fav.entry), pick(want), "Обране, та же порция");
  await page.evaluate(() => { day().food.pop(); state.favorites.pop(); save(); });
});

test("рецепт (Рецепти → внести інгредієнти → конструктор): цифры = модуль", async () => {
  await page.evaluate(() => { setTab(5); openRecipe18(1); });
  const ings = [{ k: 77, p: 2, f: 0.1, c: 17.5 }, { k: 165, p: 31, f: 3.6, c: 0 }];
  for (const [i, x] of ings.entries()) {
    await page.evaluate(i => scanIngredient18(i), i);
    for (const k of KEYS) await page.locator(`#food [name=${k}]`).fill(String(x[k]));
    await page.locator("#food button.primary").click();
  }
  await page.locator("#dishForm [name=portion]").fill("250");
  const total = Calc.sum([Calc.scale(ings[0], 400), Calc.scale(ings[1], 350)].map((v, i) => ({ ...v, grams: [400, 350][i], unit: "g" })));
  const want = Calc.share(total, 750, 250).portion;
  await page.locator("#dishForm button.primary").click();
  const e = await last();
  assert.equal(e.name, "Картопля з куркою");
  assert.deepEqual(pick(e), pick(want));
  expected.set("Картопля з куркою", pick(want));
});

test("блюдо от ИИ (поддельный ответ сервера): порция = на 100 г × вес; правка и «Обране» не меняют цифры", async () => {
  await page.evaluate(() => { setTab(6); chooseCalc19('plate'); });
  await page.locator("#text15").fill("Паста з томатним соусом");
  await page.locator("#analyze15").click();
  await page.locator("#result15").waitFor({ state: "visible" });
  const t = Calc.plate(AI_DISH.items, 50);
  assert.equal(await page.locator("#portion15").textContent(), `З’їдено ≈ ${t.portion.grams} г · ${macros(t.portion)}`);
  assert.equal(t.portion.grams, 135);
  await page.locator("#meal15").selectOption("Вечеря");
  await page.locator("#save15").click();
  const all = await food(), index = all.length - 1, e = all[index];
  assert.equal(e.name, "Паста з соусом");
  assert.deepEqual(pick(e), pick(t.portion));
  close(Calc.scale(e.per100, e.grams), e, "порция = per100 × вес");
  expected.set("Паста з соусом", pick(t.portion));
  assert.deepEqual(pick(await editSave(index)), pick(t.portion), "правка (открывается «на 100 г»)");
  const fav = await viaFavourite(index, 135);
  assert.deepEqual(pick(fav.entry), pick(t.portion));
  await page.evaluate(() => { day().food.pop(); state.favorites.pop(); save(); });
});

test("Головна, Харчування, Щоденник по приёмам пищи и Підсумок дня: одна и та же сумма", async () => {
  const all = await food();
  assert.deepEqual(all.map(e => e.name).sort(), [...expected.keys()].sort(), "в дне ровно проверенные записи");
  for (const e of all) assert.deepEqual(pick(e), expected.get(e.name), e.name);
  const sum = Calc.sum(all), byMeal = {};
  for (const e of all) (byMeal[e.meal] ??= []).push(e);
  const home = await homeText();
  assert.ok(home.includes("СПОЖИТО КАЛОРІЙ" + f(sum.k)), "Головна: калорії");
  for (const [label, k] of [["Білки", "p"], ["Жири", "f"], ["Вуглеводи", "c"]]) assert.match(home, new RegExp(label + f(sum[k]).toString().replace(".", "\\.") + " / "), "Головна: " + label);
  const diary = await diaryText();
  assert.ok(diary.includes(macros(sum)), "Харчування: итог");
  for (const [meal, list] of Object.entries(byMeal)) {
    const t = Calc.sum(list);
    assert.ok(diary.includes(`${meal}${f(t.k)} ккалБ ${f(t.p)} г · Ж ${f(t.f)} г · В ${f(t.c)} г`), "Щоденник: " + meal);
  }
  // 1.16.18: right after the total, «Підсумок дня» may show the line «з них за оцінкою ШІ: N ккал»
  const summary = (await summaryText()).replace(/з них за оцінкою ШІ: [\d.]+ ккал/, "");
  assert.ok(summary.includes(`${f(sum.k)} ккал` + macros(sum)), "Підсумок дня: итог");
  assert.deepEqual(await page.evaluate(() => [totals(), (({ k, p, f, c }) => ({ k, p, f, c }))(sum16(day().food))]), [pick(sum), pick(sum)], "totals = sum16 = модуль");
});
