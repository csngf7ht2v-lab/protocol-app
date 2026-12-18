// The calculation module on its own (no browser): rules, the three resize cases, and properties.
// Synthetic data only.
import { test } from "node:test";
import assert from "node:assert/strict";
import { Calc, SOURCE } from "./helpers/calc.mjs";

const KEYS = ["k", "p", "f", "c"];
const pick = x => Object.fromEntries(KEYS.map(k => [k, x[k]]));
const close = (a, b, eps = 1e-9) => KEYS.every(k => Math.abs(a[k] - b[k]) <= eps);
// A small seeded random generator, so every run uses the same "random" data.
function rng(seed) { return () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; }; }
const BANANA = { k: 89, p: 1.1, f: 0.3, c: 22.8 };

test("модуль чистый: не обращается к странице, полям, хранилищу и общему состоянию", () => {
  const code = SOURCE.replace(/\/\/.*$/gm, ""); // comments removed
  assert.doesNotMatch(code, /\b(document|window|localStorage|sessionStorage|state|date|day\(|\$\(|fetch|alert|render)\b/);
});

test("округление при показе: до 0,1, правильное десятичное (1,05 → 1,1)", () => {
  const cases = [[1.05, 1.1], [0.7 * 1.5, 1.1], [2.25, 2.3], [7.1 * 1.5, 10.7], [123.44, 123.4], [0.04, 0], [0, 0], [-1.05, -1.1], [-0.04, 0], [526.0000052, 526], [656.85, 656.9]];
  for (const [v, want] of cases) assert.equal(Calc.round1(v), want, String(v));
  assert.ok(Number.isNaN(Calc.round1(NaN)));
  assert.equal(Object.is(Calc.round1(-0.04), -0), false, "не показывает «-0»");
});

test("масштабирование: на 100 × количество / 100, без округления", () => {
  assert.deepEqual(Calc.scale(BANANA, 7), { k: 6.23, p: 0.077, f: 0.021, c: 1.596 });
  assert.deepEqual(Calc.scale(BANANA, 0), { k: 0, p: 0, f: 0, c: 0 });
  assert.deepEqual(Calc.scale({ k: "abc", p: null, c: "5" }, 200), { k: 0, p: 0, f: 0, c: 10 }, "нечисловые значения = 0");
});

test("масштабирование линейно", () => {
  const r = rng(7);
  for (let i = 0; i < 300; i++) {
    const per = { k: r() * 900, p: r() * 40, f: r() * 60, c: r() * 90 }, a = r() * 500, b = r() * 500;
    const sum = Calc.scale(per, a + b), parts = Calc.scale(per, a), more = Calc.scale(per, b);
    assert.ok(close(sum, Object.fromEntries(KEYS.map(k => [k, parts[k] + more[k]])), 1e-8), "a + b");
    const twice = Calc.scale(per, 2 * a);
    assert.ok(close(twice, Object.fromEntries(KEYS.map(k => [k, 2 * parts[k]])), 1e-8), "2a");
  }
});

test("сумма: одна функция; блюдо из частей = сумма частей; г и мл отдельно", () => {
  const dish = { name: "S", k: 999, p: 0, f: 0, c: 0, parts168: [{ name: "A", k: 100.05, p: 1.11, f: 2.22, c: 3.33, grams: 33 }, { name: "B", k: 50, p: 5, f: 5, c: 5, grams: 20 }] };
  assert.deepEqual(Calc.sum([dish, { k: 10, p: 1, f: 1, c: 1, grams: 250, unit: "ml" }, { k: 0.1, p: 0.2, f: 0, c: 0 }]),
    { k: 160.15, p: 7.31, f: 8.22, c: 9.33, grams: 53, ml: 250, unknown: 1 });
});

test("порядок записей не влияет на сумму", () => {
  const r = rng(11), items = Array.from({ length: 40 }, (_, i) => ({ k: r() * 700, p: r() * 50, f: r() * 40, c: r() * 90, grams: i % 5 ? r() * 300 : undefined, unit: i % 3 ? "g" : "ml" }));
  const want = Calc.sum(items);
  for (let t = 0; t < 50; t++) {
    const shuffled = items.slice().sort(() => r() - 0.5);
    assert.deepEqual(Calc.sum(shuffled), want);
  }
});

test("форма: «на 100» и «на порцію»; per100 для порції считается из введённых чисел", () => {
  assert.deepEqual(Calc.fromForm("100", 7, BANANA), { k: 6.23, p: 0.077, f: 0.021, c: 1.596, per100: BANANA });
  const portion = { k: 312.4, p: 19.6, f: 14.2, c: 25.7 };
  const e = Calc.fromForm("portion", 140, portion);
  assert.deepEqual(pick(e), portion);
  assert.equal(e.per100Auto, true);
  assert.ok(close(e.per100, { k: 312.4 / 1.4, p: 19.6 / 1.4, f: 14.2 / 1.4, c: 25.7 / 1.4 }, 1e-12));
  assert.deepEqual(Calc.fromForm("portion", 0, portion), portion, "без количества per100 не считается");
});

test("foodBase13 (base): известный per100 главнее; per100 никогда не берётся из округлённой копии", () => {
  assert.deepEqual(Calc.base({ name: "x", k: 6.2, grams: 7, per100: BANANA }), { ...BANANA, mode: "100" });
  const entry = { name: "x", grams: 7, ...Calc.fromForm("100", 7, BANANA) };
  assert.deepEqual(Calc.base(entry), { ...BANANA, mode: "100" });
  assert.deepEqual(Calc.base({ name: "x", k: 89, p: 1, f: 1, c: 1, mode: "100", grams: 100 }), { name: "x", k: 89, p: 1, f: 1, c: 1, mode: "100", grams: 100 });
  assert.deepEqual(Calc.base({ name: "x", k: 300, p: 10, f: 10, c: 30 }), { name: "x", k: 300, p: 10, f: 10, c: 30, mode: "portion" });
});

test("resizeFav16 (resize): три способа сохранения дают одни и те же цифры", () => {
  const withPer = { name: "Банан", grams: 7, ...Calc.fromForm("100", 7, BANANA) };
  const { per100, ...noPer } = withPer;
  const other = { name: "Йогурт", grams: 200, ...Calc.fromForm("100", 200, { k: 60, p: 4, f: 2, c: 7 }) };
  const dish = { name: "Страва", grams: 207, unit: "g", parts168: [withPer, other], ...pick(Calc.sum([withPer, other])) };
  for (const amount of [1, 14, 120, 300, 1234.5]) {
    const a = Calc.resize(withPer, amount), b = Calc.resize(noPer, amount), want = Calc.scale(BANANA, amount);
    assert.deepEqual(pick(a), want, "с per100, " + amount);
    assert.deepEqual(pick(b), want, "без per100, " + amount);
    const d = Calc.resize(dish, 207 * amount / 7);
    assert.ok(close(d.parts168[0], want), "блюдо из частей, " + amount);
    assert.deepEqual(pick(d), pick(Calc.sum(d.parts168)), "итог блюда = сумма частей");
  }
  assert.deepEqual(Calc.resize(withPer, 7), withPer, "то же количество — копия");
  assert.equal(Calc.resize(withPer, 0), null);
  assert.equal(Calc.resize(withPer, NaN), null);
  assert.deepEqual(Calc.resize({ name: "y", k: 5, p: 0, f: 0, c: 1 }, 10), { name: "y", k: 5, p: 0, f: 0, c: 1 }, "без количества — копия");
});

test("изменить порцию туда и обратно возвращает исходные цифры", () => {
  const r = rng(5);
  for (let i = 0; i < 200; i++) {
    const per = { k: Math.round(r() * 9000) / 10, p: Math.round(r() * 400) / 10, f: Math.round(r() * 600) / 10, c: Math.round(r() * 900) / 10 };
    const g = Math.round(r() * 5000) / 10 + 1, other = Math.round(r() * 5000) / 10 + 1;
    const e = { name: "x", grams: g, ...Calc.fromForm("100", g, per) };
    const back = Calc.resize(Calc.resize(e, other), g);
    assert.deepEqual(back, e, JSON.stringify([per, g, other]));
    const portionEntry = { name: "y", grams: g, ...Calc.fromForm("portion", g, per) };
    assert.deepEqual(pick(Calc.resize(Calc.resize(portionEntry, other), g)), pick(portionEntry), "порция без «на 100»");
  }
});

test("сохранить, открыть и снова сохранить запись: цифры не меняются", () => {
  const r = rng(3);
  for (let i = 0; i < 200; i++) {
    const per = { k: Math.round(r() * 9000) / 10, p: Math.round(r() * 400) / 10, f: Math.round(r() * 600) / 10, c: Math.round(r() * 900) / 10 };
    const g = Math.round(r() * 5000) / 10 + 1;
    const e = Calc.fromForm("100", g, per);                       // saved
    const again = Calc.fromForm("100", g, Calc.base({ ...e, grams: g })); // opened (per100 into the fields) and saved
    assert.deepEqual(again, e);
    const p = Calc.fromForm("portion", g, per);                    // a portion entry opens as a portion
    assert.deepEqual(Calc.fromForm("portion", g, pick(p)), p);
    const readded = Calc.fromForm("100", g, Calc.base({ ...p, grams: g })); // re-added from «Нещодавні» as per 100
    assert.ok(close(readded, p), "повторное добавление порции");
  }
});

test("блюдо: итог = сумма частей; на 100 г готового; съеденная порция через ту же формулу", () => {
  const ing = [{ name: "Курка", grams: 200, k: 120, p: 22.5, f: 2.6, c: 0 }, { name: "Рис", grams: 80, k: 365, p: 7.1, f: 0.7, c: 80 }];
  const t = Calc.sum(ing.map(Calc.portion));
  assert.deepEqual(t, { k: 532, p: 50.68, f: 5.76, c: 64, grams: 280, ml: 0, unknown: 0 });
  const s = Calc.share(t, 250, 180);
  assert.ok(close(s.per100, { k: 212.8, p: 20.272, f: 2.304, c: 25.6 }, 1e-12));
  assert.deepEqual(s.portion, Calc.scale(s.per100, 180));
  assert.ok(close(s.portion, { k: 383.04, p: 36.4896, f: 4.1472, c: 46.08 }));
  assert.deepEqual(Calc.share(t, 0, 0), { per100: null, portion: { k: 532, p: 50.68, f: 5.76, c: 64 } });
});

test("блюдо с фото (plate): сумма ингредиентов, процент съеденного, порция = на 100 × вес", () => {
  const t = Calc.plate([{ name: "Рис", grams: 150, k: 130, p: 2.7, f: 0.3, c: 28 }, { name: "Курка", grams: 120, k: 165, p: 31, f: 3.6, c: 0 }], 50);
  assert.deepEqual(t.full, { grams: 270, k: 393, p: 41.25, f: 4.77, c: 42 });
  assert.deepEqual(t.portion, { grams: 135, ...Calc.scale(t.per100, 135) });
  assert.ok(close(t.portion, { k: 196.5, p: 20.625, f: 2.385, c: 21 }));
});
