// Daily balance (1.16.17), the module on its own: thresholds exactly on the borders and just past them,
// an empty day, today, maintenance, and the texts. Synthetic data only.
import { test } from "node:test";
import assert from "node:assert/strict";
import { Balance, BALANCE_SOURCE } from "./helpers/calc.mjs";

const GOALS = { k: 2000, p: 100, f: 100, c: 100 };
const day = (totals, extra = {}) => Balance.day({ totals: { k: 0, p: 0, f: 0, c: 0, ...totals }, goals: GOALS, count: 1, today: false, maintenance: null, ...extra });

test("модуль баланса чистый: без страницы, хранилища, даты", () => {
  const code = BALANCE_SOURCE.replace(/\/\/.*$/gm, "");
  assert.doesNotMatch(code, /\b(document|window|localStorage|day\(\)|\$\(|fetch|alert|render|today\(|Date)\b/);
  assert.doesNotMatch(code, /(?<![.\w])state\./, "не читает данные приложения (state.)");
});

test("пороги и тексты в одном месте", () => {
  assert.deepEqual(Balance.T.KCAL, { low: 0.9, high: 1.05 });
  assert.deepEqual(Balance.T.MACRO, { low: 0.9, high: 1.15 });
  assert.equal(Balance.T.TEXT.within, "У межах цілі"); assert.equal(Balance.T.TEXT.over, "Перевищення цілі"); assert.equal(Balance.T.TEXT.under, "Нижче цілі");
  assert.equal(Balance.T.TEXT.empty, "Записів ще немає"); assert.equal(Balance.T.TEXT.left, "Залишилось");
});

test("калории: ровно 90% и 105% — «У межах», чуть меньше 90% — «Нижче», чуть больше 105% — «Перевищення»", () => {
  const s = k => day({ k }).k.state;
  assert.equal(s(1800), "within"); assert.equal(s(1799.9), "under"); assert.equal(s(2100), "within"); assert.equal(s(2100.1), "over");
  assert.equal(s(2000), "within"); assert.equal(s(0), "under");
  assert.equal(day({ k: 0.9 * 2000 }).k.state, "within", "90% как дробное произведение");
  assert.equal(Balance.day({ totals: { k: 1890, p: 0, f: 0, c: 0 }, goals: { k: 2100 }, count: 1 }).k.state, "within", "1890 из 2100 = ровно 90%");
});

test("белки, жиры, углеводы: 90% и 115% — «У межах», за границами — «Нижче» и «Перевищення»", () => {
  for (const key of ["p", "f", "c"]) {
    const s = v => day({ [key]: v })[key].state;
    assert.deepEqual([s(89.9), s(90), s(100), s(115), s(115.1)], ["under", "within", "within", "within", "over"], key);
  }
  assert.equal(day({ k: 2100, p: 110 }).p.state, "within", "110% белка — в пределах (порог 115%)");
  assert.equal(day({ k: 2110 }).k.state, "over", "105,5% калорий — уже превышение (порог 105%)");
});

test("статус дня — по калориям; остаток и превышение в цифрах", () => {
  const r = day({ k: 2300, p: 50, f: 120, c: 100 });
  assert.equal(r.state, "over");
  assert.deepEqual([r.k.rest, r.p.state, r.p.rest, r.f.state, r.f.rest], [-300, "under", 50, "over", -20]);
});

test("сегодня: недобор — «Залишилось» (left), а не «Нижче цілі»; превышение и «у межах» как обычно", () => {
  const t = totals => Balance.day({ totals, goals: GOALS, count: 2, today: true });
  const r = t({ k: 500, p: 10, f: 10, c: 10 });
  assert.equal(r.state, "left"); assert.deepEqual([r.p.state, r.f.state, r.c.state], ["left", "left", "left"]);
  assert.equal(r.k.rest, 1500);
  assert.equal(t({ k: 2500, p: 100, f: 100, c: 100 }).state, "over");
  assert.equal(t({ k: 1900, p: 100, f: 100, c: 100 }).state, "within");
});

test("день без записей: «Записів ще немає», не «Нижче цілі» и не нулевое питание", () => {
  const r = Balance.day({ totals: { k: 0, p: 0, f: 0, c: 0 }, goals: GOALS, count: 0, today: false, maintenance: 2500 });
  assert.deepEqual(r, { state: "empty", k: null, p: null, f: null, c: null, maintenance: null });
});

test("цель не задана (0): «Ціль не задано» вместо статуса", () => {
  const r = Balance.day({ totals: { k: 100, p: 10, f: 0, c: 0 }, goals: { k: 2000, p: 0, f: 50, c: 100 }, count: 1 });
  assert.equal(r.p.state, "noGoal");
});

test("відносно підтримання: только с поддержанием; дефицит/профицит — по сравнению с поддержанием, а не с целью", () => {
  assert.equal(day({ k: 2300 }).maintenance, null, "без поддержания строки нет");
  const over = day({ k: 2300 }, { maintenance: 2760 });
  assert.equal(over.k.state, "over", "превышение цели…");
  assert.deepEqual(over.maintenance, { maintenance: 2760, diff: -460, kind: "deficit", today: false }, "…и при этом дефицит относительно поддержания");
  assert.equal(day({ k: 2900 }, { maintenance: 2760 }).maintenance.kind, "surplus");
  assert.equal(day({ k: 2760.3 }, { maintenance: 2760 }).maintenance.kind, "even");
  assert.equal(Balance.day({ totals: { k: 800 }, goals: GOALS, count: 1, today: true, maintenance: 2760 }).maintenance.today, true);
});
