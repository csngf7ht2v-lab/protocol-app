// Calculations of calories and macros, pinned AS THEY ARE today (version 1.16.13).
// Nothing here is a statement that the numbers are right. Tests named «ИЗВЕСТНОЕ РАСХОЖДЕНИЕ»
// pin a known inconsistency found in the audit; they will change when one shared
// calculation module replaces these functions. Only synthetic data.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { launch, openApp } from "./helpers/app.mjs";

let browser, app;
before(async () => { browser = await launch(); app = await openApp(browser); });
after(async () => { assert.deepEqual(app.errors, []); await browser.close(); });
const run = (fn, arg) => app.page.evaluate(fn, arg);
const KNOWN = "ИЗВЕСТНОЕ РАСХОЖДЕНИЕ";
// Banana-like product: 89 kcal, 1.1 / 0.3 / 22.8 g per 100 g.
const BANANA = { k: 89, p: 1.1, f: 0.3, c: 22.8 };

test("nutrients13: на 100 г × доля, каждый показатель округляется до 0,1", async () => {
  assert.deepEqual(await run(b => nutrients13(b, 7 / 100), BANANA), { k: 6.2, p: 0.1, f: 0, c: 1.6 });
  assert.deepEqual(await run(b => nutrients13(b, 2.5), BANANA), { k: 222.5, p: 2.8, f: 0.8, c: 57 });
  assert.deepEqual(await run(() => nutrients13({ k: "abc", p: null, f: undefined, c: "5" })), { k: 0, p: 0, f: 0, c: 5 }, "нечисловые значения = 0");
});

test(`${KNOWN}: сырой и готовый продукт не различаются (в базе только сухой рис)`, async () => {
  const r = await run(() => { const rice = builtin.find(x => x.name.startsWith("Рис")); return { name: rice.name, keys: Object.keys(rice).sort(), portion: nutrients13(rice, 150 / 100) }; });
  assert.equal(r.name, "Рис білий, сухий (орієнтовно)");
  assert.deepEqual(r.keys, ["c", "f", "grams", "k", "mode", "name", "p"], "нет поля «сырой/готовый»");
  assert.deepEqual(r.portion, { k: 547.5, p: 10.6, f: 1, c: 120 }, "150 г готового риса посчитаются как 150 г сухого");
});

test(`${KNOWN}: fmt округляет 1,05 до 1, а не до 1,1 (особенность дробных чисел в компьютере)`, async () => {
  assert.deepEqual(await run(() => [fmt(0.7 * 1.5), fmt(1.05), fmt(7.1 * 1.5), fmt(2.25)]), [1, 1.1, 10.6, 2.3]);
});

test("foodBase13: per100 главнее; mode 100 как есть; без количества — порция", async () => {
  assert.deepEqual(await run(b => foodBase13({ name: "x", k: 6.2, grams: 7, per100: b }), BANANA), { ...BANANA, mode: "100" });
  assert.deepEqual(await run(() => foodBase13({ name: "x", k: 89, p: 1, f: 1, c: 1, mode: "100", grams: 100 })), { name: "x", k: 89, p: 1, f: 1, c: 1, mode: "100", grams: 100 });
  assert.deepEqual(await run(() => foodBase13({ name: "x", k: 300, p: 10, f: 10, c: 30 })), { name: "x", k: 300, p: 10, f: 10, c: 30, mode: "portion" });
});

test(`${KNOWN}: foodBase13 восстанавливает «на 100 г» из уже округлённой порции`, async () => {
  // 7 g of the banana were saved as 6.2 / 0.1 / 0 / 1.6 (rounded). Without per100 the base is rebuilt from those.
  const r = await run(() => foodBase13({ name: "x", k: 6.2, p: 0.1, f: 0, c: 1.6, grams: 7, mode: "portion" }));
  assert.deepEqual(r, { k: 88.57142857, p: 1.42857143, f: 0, c: 22.85714286, mode: "100" }, "вместо 89 / 1,1 / 0,3 / 22,8");
});

test(`${KNOWN}: resizeFav16 даёт разные цифры для одного продукта в зависимости от того, сохранён ли per100`, async () => {
  const [withoutBase, withBase] = await run(b => [
    resizeFav16({ name: "x", k: 6.2, p: 0.1, f: 0, c: 1.6, grams: 7, mode: "portion" }, 300),
    resizeFav16({ name: "x", k: 6.2, p: 0.1, f: 0, c: 1.6, grams: 7, mode: "portion", per100: b }, 300)
  ], BANANA);
  assert.deepEqual([withoutBase.k, withoutBase.p, withoutBase.f, withoutBase.c], [265.7, 4.3, 0, 68.6], "пропорция от округлённой порции");
  assert.deepEqual([withBase.k, withBase.p, withBase.f, withBase.c], [267, 3.3, 0.9, 68.4], "от per100");
});

test("resizeFav16: то же количество — копия; ноль или не число — null; без количества — копия", async () => {
  const r = await run(() => {
    const x = { name: "x", k: 10, p: 1, f: 1, c: 1, grams: 50 };
    return [resizeFav16(x, 50), resizeFav16(x, 0), resizeFav16(x, NaN), resizeFav16({ name: "y", k: 5, p: 0, f: 0, c: 1 }, 10)];
  });
  assert.deepEqual(r, [{ name: "x", k: 10, p: 1, f: 1, c: 1, grams: 50 }, null, null, { name: "y", k: 5, p: 0, f: 0, c: 1 }]);
});

const PARTS = [
  { name: "A", meal: "Обід", k: 100.05, p: 1.11, f: 2.22, c: 3.33, grams: 33, unit: "g" },
  { name: "B", meal: "Обід", k: 50, p: 5, f: 5, c: 5, grams: 20, unit: "g" }
];

test("merge168: объединяет записи одного приёма пищи, сумма без округления, вес — если единицы одинаковые", async () => {
  const [g] = await run(p => merge168(p, [0, 1], " Страва "), PARTS);
  assert.deepEqual({ ...g, parts168: g.parts168.length }, { name: "Страва", meal: "Обід", mode: "portion", parts168: 2, estimated: false, k: 150.05, p: 6.11, f: 7.22, c: 8.33, unit: "g", grams: 53 });
  assert.equal(await run(() => merge168([{ name: "A", meal: "Обід", k: 1, p: 1, f: 1, c: 1 }, { name: "B", meal: "Вечеря", k: 1, p: 1, f: 1, c: 1 }], [0, 1], "X")), null, "разные приёмы пищи");
  assert.equal(await run(p => merge168(p, [0], "X"), PARTS), null, "меньше двух записей");
  assert.equal(await run(p => merge168(p, [0, 1], "   "), PARTS), null, "пустое название");
  const rows = await run(p => merge168([{ name: "Z", meal: "Обід", k: 1, p: 0, f: 0, c: 0 }, ...p], [1, 2], "S").map(x => x.name), PARTS);
  assert.deepEqual(rows, ["Z", "S"], "блюдо встаёт на место первой выбранной записи");
});

test(`${KNOWN}: merge168 и sum16 считают мл отдельно от г, без плотности; смешанное блюдо остаётся без веса`, async () => {
  const [g] = await run(() => merge168([{ name: "A", meal: "Обід", k: 10, p: 1, f: 1, c: 1, grams: 100, unit: "g" }, { name: "B", meal: "Обід", k: 40, p: 0, f: 0, c: 10, grams: 200, unit: "ml" }], [0, 1], "Мікс"));
  assert.equal(g.k, 50); assert.equal("grams" in g, false); assert.equal("unit" in g, false);
  const s = await run(() => sum16([{ k: 1.04, p: 1, f: 1, c: 1, grams: 10, unit: "g" }, { k: 1.04, p: 1, f: 1, c: 1, grams: 20, unit: "ml" }, { k: 1, p: 0, f: 0, c: 0 }]));
  assert.deepEqual(s, { k: 3.08, p: 2, f: 2, c: 2, grams: 10, ml: 20, unknown: 1 });
});

test("sum16: блюдо с parts168 раскладывает на составные части", async () => {
  const s = await run(p => { const [g] = merge168(p, [0, 1], "S"); return sum16([g, { k: 10, p: 1, f: 1, c: 1, grams: 5 }]); }, PARTS);
  assert.deepEqual(s, { k: 160.05, p: 7.11, f: 8.22, c: 9.33, grams: 58, ml: 0, unknown: 0 });
});

test(`${KNOWN}: resizeFav16 для блюда с parts168 не округляет, в отличие от обычных записей`, async () => {
  const r = await run(p => resizeFav16(merge168(p, [0, 1], "S")[0], 100), PARTS);
  assert.equal(r.grams, 100);
  assert.equal(r.k, 283.11320754716985);
  assert.equal(r.parts168[0].grams, 62.264150943396224);
});

test("split168: блюдо снова становится отдельными записями с приёмом пищи блюда; название блюда пропадает", async () => {
  const day = await run(p => {
    date = "2030-01-01"; state.days[date] = { food: [{ name: "Z", meal: "Сніданок", k: 1, p: 0, f: 0, c: 0 }], water: 0, done: [], weight: null };
    const [g] = merge168(p, [0, 1], "S"); g.meal = "Вечеря"; state.days[date].food.push(g);
    split168(1);
    return state.days[date].food.map(x => [x.name, x.meal, x.k, x.grams]);
  }, PARTS);
  assert.deepEqual(day, [["Z", "Сніданок", 1, undefined], ["A", "Вечеря", 100.05, 33], ["B", "Вечеря", 50, 20]]);
  assert.equal(await run(() => { const before = JSON.stringify(state.days[date].food); split168(0); return JSON.stringify(state.days[date].food) === before; }), true, "обычная запись не меняется");
});

test("totals: сумма записей выбранного дня (верхний уровень, без раскладывания)", async () => {
  const t = await run(() => { date = "2030-01-02"; state.days[date] = { food: [{ k: 100.04, p: 1, f: 2, c: 3 }, { k: "50", p: 0.5, f: 0, c: 10 }, { k: null }], water: 0, done: [], weight: null }; return totals(); });
  assert.deepEqual(t, { k: 150.04000000000002, p: 1.5, f: 2, c: 13 }, "сумма не округляется, на экране её округляет fmt");
  assert.deepEqual(await run(() => { date = "2030-01-03"; delete state.days[date]; return totals(); }), { k: 0, p: 0, f: 0, c: 0 }, "пустой день");
});

test(`${KNOWN}: «Головна» (totals) и «Щоденник» (sum16) могут показать разные числа для одного блюда`, async () => {
  // A dish whose own numbers do not match its parts (e.g. from an imported or older file).
  const r = await run(p => { date = "2030-01-04"; const [g] = merge168(p, [0, 1], "S"); g.k = 200; state.days[date] = { food: [g], water: 0, done: [], weight: null }; return [totals().k, sum16(state.days[date].food).k]; }, PARTS);
  assert.deepEqual(r, [200, 150.05]);
});

test("calcPlate15: сумма ингредиентов (на 100 г × вес), процент съеденного, округляется только порция", async () => {
  const r = await run(() => calcPlate15([{ name: "Рис", grams: 150, k: 130, p: 2.7, f: 0.3, c: 28 }, { name: "Курка", grams: 120, k: 165, p: 31, f: 3.6, c: 0 }], 50));
  assert.deepEqual(r.portion, { grams: 135, k: 196.5, p: 20.6, f: 2.4, c: 21 });
  assert.deepEqual([r.full.grams, r.full.k, r.full.p, r.full.c], [270, 393, 41.25, 42]);
  assert.equal(r.per100.k, 145.55555555555554, "на 100 г без округления");
  const bad = await run(() => [calcPlate15([], 100), calcPlate15([{ name: "a", grams: 100, k: 1, p: 1, f: 1, c: 1 }], 0), calcPlate15([{ name: " ", grams: 100, k: 1, p: 1, f: 1, c: 1 }], 100),
    calcPlate15([{ name: "a", grams: 0, k: 1, p: 1, f: 1, c: 1 }], 100), calcPlate15([{ name: "a", grams: 10, k: 1001, p: 1, f: 1, c: 1 }], 100), calcPlate15([{ name: "a", grams: 10, k: 1, p: 101, f: 1, c: 1 }], 100)]);
  assert.deepEqual(bad, [null, null, null, null, null, null]);
});

test("official1610: справочник McDonald's, перевод в «на 100 г» и обратно даёт те же цифры порции", async () => {
  const r = await run(() => { const m = official1610("Біг Мак з Макдональдз"); return { m, back: calcPlate15(m.items, 100).portion }; });
  assert.equal(r.m.name, "Біг Мак · McDonald’s");
  assert.deepEqual(r.m.items, [{ name: "Біг Мак", grams: 212, k: 248.11321, p: 12.73585, f: 12.73585, c: 20.28302 }]);
  assert.equal(r.m.official, true);
  assert.deepEqual(r.back, { grams: 212, k: 526, p: 27, f: 27, c: 43 });
  assert.equal((await run(() => official1610("картопля фрі середня з маку"))).items[0].grams, 90);
  assert.equal(await run(() => official1610("чізбургер")), null, "без названия сети — нет совпадения");
  assert.equal(await run(() => official1610("бігмак")).then(x => x?.items[0].name), "Біг Мак", "Біг Мак узнаётся и без названия сети");
  assert.equal(await run(() => official1610("піца з Макдональдз")), null, "нет в справочнике");
});
