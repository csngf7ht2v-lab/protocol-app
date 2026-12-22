// Calculations as the app uses them (1.16.14), in the browser: the app's functions must give the same
// numbers as the calculation module. Tests named «ИЗВЕСТНОЕ РАСХОЖДЕНИЕ» pin what is deliberately not
// fixed yet (raw/cooked weight and ml without density: later steps). Synthetic data only.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { launch, openApp } from "./helpers/app.mjs";

let browser, app;
before(async () => { browser = await launch(); app = await openApp(browser); });
after(async () => { assert.deepEqual(app.errors, []); await browser.close(); });
const run = (fn, arg) => app.page.evaluate(fn, arg);
const KNOWN = "ИЗВЕСТНОЕ РАСХОЖДЕНИЕ";
const BANANA = { k: 89, p: 1.1, f: 0.3, c: 22.8 };
const KEYS = ["k", "p", "f", "c"];
const pick = x => Object.fromEntries(KEYS.map(k => [k, x[k]]));

test("округление при показе в приложении: 1,05 → 1,1 (было 1)", async () => {
  assert.deepEqual(await run(() => [fmt(0.7 * 1.5), fmt(1.05), fmt(7.1 * 1.5), fmt(2.25), macros16({ k: 1.05, p: 0.7 * 1.5, f: 0.05, c: 0.04 })]),
    [1.1, 1.1, 10.7, 2.3, "1.1 ккал · Б 1.1 / Ж 0.1 / В 0 г"]);
});

test(`${KNOWN}: сырой и готовый продукт не различаются (в базе только сухой рис)`, async () => {
  const r = await run(() => { const rice = builtin.find(x => x.name.startsWith("Рис")); return { name: rice.name, keys: Object.keys(rice).sort(), portion: Calc1614.scale(rice, 150) }; });
  assert.equal(r.name, "Рис білий, сухий (орієнтовно)");
  assert.deepEqual(r.keys, ["c", "f", "grams", "k", "mode", "name", "p", "source"], "нет поля «сырой/готовый» (source — источник данных, 1.16.18)");
  assert.deepEqual(r.portion, { k: 547.5, p: 10.65, f: 1.05, c: 120 }, "150 г готового риса посчитаются как 150 г сухого");
});

test("foodBase13: известный per100 главнее; per100 не пересчитывается из сохранённой порции", async () => {
  assert.deepEqual(await run(b => foodBase13({ name: "x", k: 6.2, grams: 7, per100: b }), BANANA), { ...BANANA, mode: "100" });
  // a stored per100 is used as is, even if the saved portion was rounded by an old version
  assert.deepEqual(await run(() => foodBase13({ name: "x", k: 6.2, p: 0.1, f: 0, c: 1.6, grams: 7, per100: { k: 89, p: 1.1, f: 0.3, c: 22.8 }, per100Auto: true })), { ...BANANA, mode: "100" });
  assert.deepEqual(await run(() => foodBase13({ name: "x", k: 89, p: 1, f: 1, c: 1, mode: "100", grams: 100 })), { name: "x", k: 89, p: 1, f: 1, c: 1, mode: "100", grams: 100 });
  assert.deepEqual(await run(() => foodBase13({ name: "x", k: 300, p: 10, f: 10, c: 30 })), { name: "x", k: 300, p: 10, f: 10, c: 30, mode: "portion" });
});

test("resizeFav16: с per100, без per100 и в блюде из частей — одни и те же цифры", async () => {
  const r = await run(b => {
    const withPer = { name: "Банан", grams: 7, ...Calc1614.fromForm("100", 7, b) };
    const { per100, ...noPer } = withPer;
    const [dish] = merge168([{ ...withPer, meal: "Обід" }, { name: "Йогурт", meal: "Обід", grams: 200, unit: "g", ...Calc1614.fromForm("100", 200, { k: 60, p: 4, f: 2, c: 7 }) }], [0, 1], "Страва");
    return [resizeFav16(withPer, 300), resizeFav16(noPer, 300), resizeFav16(dish, 207 * 300 / 7).parts168[0], Calc1614.scale(b, 300)];
  }, BANANA);
  assert.deepEqual(pick(r[0]), r[3]); assert.deepEqual(pick(r[1]), r[3]);
  assert.ok(KEYS.every(k => Math.abs(r[2][k] - r[3][k]) < 1e-9), "часть блюда");
  assert.deepEqual(r[3], { k: 267, p: 3.3, f: 0.9, c: 68.4 });
});

test("resizeFav16 для блюда из частей: итог = сумма частей, части меняются пропорционально", async () => {
  const r = await run(() => {
    const parts = [{ name: "A", meal: "Обід", grams: 33, unit: "g", ...Calc1614.fromForm("100", 33, { k: 303, p: 3.4, f: 6.7, c: 10 }) }, { name: "B", meal: "Обід", grams: 20, unit: "g", ...Calc1614.fromForm("100", 20, { k: 250, p: 25, f: 25, c: 25 }) }];
    const [g] = merge168(parts, [0, 1], "S"), big = resizeFav16(g, 106);
    return { big, sum: sum16(big.parts168), a: resizeFav16(parts[0], 66), back: resizeFav16(big, 53) };
  });
  assert.equal(r.big.grams, 106);
  assert.deepEqual(pick(r.big), pick(r.sum));
  assert.deepEqual(r.big.parts168.map(p => p.grams), [66, 40]);
  assert.deepEqual(pick(r.big.parts168[0]), pick(r.a));
  assert.deepEqual(r.back.parts168.map(p => p.grams), [33, 20], "туда и обратно");
});

const PARTS = [
  { name: "A", meal: "Обід", k: 100.05, p: 1.11, f: 2.22, c: 3.33, grams: 33, unit: "g" },
  { name: "B", meal: "Обід", k: 50, p: 5, f: 5, c: 5, grams: 20, unit: "g" }
];

test("merge168: объединяет записи одного приёма пищи, итог = сумма частей, вес — если единицы одинаковые", async () => {
  const [g] = await run(p => merge168(p, [0, 1], " Страва "), PARTS);
  assert.deepEqual({ ...g, parts168: g.parts168.length }, { name: "Страва", meal: "Обід", mode: "portion", parts168: 2, estimated: false, k: 150.05, p: 6.11, f: 7.22, c: 8.33, unit: "g", grams: 53,
    source: { type: "unknown", confirmed: false, edited: false, ref: "parts" } });
  assert.equal(await run(() => merge168([{ name: "A", meal: "Обід", k: 1, p: 1, f: 1, c: 1 }, { name: "B", meal: "Вечеря", k: 1, p: 1, f: 1, c: 1 }], [0, 1], "X")), null, "разные приёмы пищи");
  assert.equal(await run(p => merge168(p, [0], "X"), PARTS), null, "меньше двух записей");
  assert.equal(await run(p => merge168(p, [0, 1], "   "), PARTS), null, "пустое название");
  const rows = await run(p => merge168([{ name: "Z", meal: "Обід", k: 1, p: 0, f: 0, c: 0 }, ...p], [1, 2], "S").map(x => x.name), PARTS);
  assert.deepEqual(rows, ["Z", "S"], "блюдо встаёт на место первой выбранной записи");
});

test(`${KNOWN}: мл считаются отдельно от г, без плотности; смешанное блюдо остаётся без веса`, async () => {
  const [g] = await run(() => merge168([{ name: "A", meal: "Обід", k: 10, p: 1, f: 1, c: 1, grams: 100, unit: "g" }, { name: "B", meal: "Обід", k: 40, p: 0, f: 0, c: 10, grams: 200, unit: "ml" }], [0, 1], "Мікс"));
  assert.equal(g.k, 50); assert.equal("grams" in g, false); assert.equal("unit" in g, false);
  const s = await run(() => sum16([{ k: 1.04, p: 1, f: 1, c: 1, grams: 10, unit: "g" }, { k: 1.04, p: 1, f: 1, c: 1, grams: 20, unit: "ml" }, { k: 1, p: 0, f: 0, c: 0 }]));
  assert.deepEqual(s, { k: 3.08, p: 2, f: 2, c: 2, grams: 10, ml: 20, unknown: 1 });
});

test("split168: блюдо снова становится отдельными записями с приёмом пищи блюда; название блюда пропадает", async () => {
  const day = await run(p => {
    date = "2030-01-01"; state.days[date] = { food: [{ name: "Z", meal: "Сніданок", k: 1, p: 0, f: 0, c: 0 }], water: 0, done: [], weight: null };
    const [g] = merge168(p, [0, 1], "S"); g.meal = "Вечеря"; state.days[date].food.push(g);
    split168(1);
    return state.days[date].food.map(x => [x.name, x.meal, x.k, x.grams]);
  }, PARTS);
  assert.deepEqual(day, [["Z", "Сніданок", 1, undefined], ["A", "Вечеря", 100.05, 33], ["B", "Вечеря", 50, 20]]);
});

test("totals и sum16: одна и та же сумма, «Головна» и «Щоденник» не могут разойтись", async () => {
  const r = await run(p => {
    date = "2030-01-02";
    const [g] = merge168(p, [0, 1], "S"); g.k = 200; // a dish whose own number does not match its parts (old or edited file)
    state.days[date] = { food: [{ k: 100.04, p: 1, f: 2, c: 3 }, { k: "50", p: 0.5, f: 0, c: 10 }, { k: null }, g], water: 0, done: [], weight: null };
    const s = sum16(state.days[date].food);
    return [totals(), { k: s.k, p: s.p, f: s.f, c: s.c }];
  }, PARTS);
  assert.deepEqual(r[0], r[1]);
  assert.deepEqual(r[0], { k: 300.09, p: 7.61, f: 9.22, c: 21.33 }, "блюдо считается по частям: 150.05, а не 200");
  assert.deepEqual(await run(() => { date = "2030-01-03"; delete state.days[date]; return totals(); }), { k: 0, p: 0, f: 0, c: 0 }, "пустой день");
});

test("calcPlate15: проверки как раньше, расчёт — через модуль", async () => {
  const r = await run(() => [calcPlate15([{ name: "Рис", grams: 150, k: 130, p: 2.7, f: 0.3, c: 28 }, { name: "Курка", grams: 120, k: 165, p: 31, f: 3.6, c: 0 }], 50),
    Calc1614.plate([{ name: "Рис", grams: 150, k: 130, p: 2.7, f: 0.3, c: 28 }, { name: "Курка", grams: 120, k: 165, p: 31, f: 3.6, c: 0 }], 50)]);
  assert.deepEqual(r[0], r[1]);
  const bad = await run(() => [calcPlate15([], 100), calcPlate15([{ name: "a", grams: 100, k: 1, p: 1, f: 1, c: 1 }], 0), calcPlate15([{ name: " ", grams: 100, k: 1, p: 1, f: 1, c: 1 }], 100),
    calcPlate15([{ name: "a", grams: 0, k: 1, p: 1, f: 1, c: 1 }], 100), calcPlate15([{ name: "a", grams: 10, k: 1001, p: 1, f: 1, c: 1 }], 100), calcPlate15([{ name: "a", grams: 10, k: 1, p: 101, f: 1, c: 1 }], 100),
    calcPlate15([{ name: "a", grams: 0.04, k: 1, p: 1, f: 1, c: 1 }], 100)]);
  assert.deepEqual(bad, [null, null, null, null, null, null, null]);
});

test("official1610: справочник McDonald's, порция после перевода в «на 100 г» и обратно — те же цифры", async () => {
  const r = await run(() => { const m = official1610("Біг Мак з Макдональдз"); return { m, back: calcPlate15(m.items, 100).portion }; });
  assert.equal(r.m.name, "Біг Мак · McDonald’s");
  assert.equal(r.m.items[0].grams, 212);
  assert.equal(r.m.official, true);
  assert.deepEqual(r.back, { grams: 212, k: 526, p: 27, f: 27, c: 43 });
  assert.equal((await run(() => official1610("картопля фрі середня з маку"))).items[0].grams, 90);
  assert.equal(await run(() => official1610("чізбургер")), null, "без названия сети — нет совпадения");
  assert.equal(await run(() => official1610("бігмак")).then(x => x?.items[0].name), "Біг Мак", "Біг Мак узнаётся и без названия сети");
  assert.equal(await run(() => official1610("піца з Макдональдз")), null, "нет в справочнике");
});
