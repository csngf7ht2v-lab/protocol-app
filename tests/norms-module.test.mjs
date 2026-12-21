// Profile → norms (1.16.15), the module on its own (no browser). Hand-checked examples, the goals,
// the calorie floor, ages 13/14/17/18, calories against Б/Ж/В, and goals by date. Synthetic data only.
import { test } from "node:test";
import assert from "node:assert/strict";
import { Norms, NORMS_SOURCE } from "./helpers/calc.mjs";

const ON = "2026-12-21";
const MAN = { sex: "m", birthDate: null, age: 30, ageDate: ON, height: 180, weight: 80, target: null, activity: 3, goal: "maintain" };
const WOMAN = { sex: "f", birthDate: null, age: 25, ageDate: ON, height: 165, weight: 60, target: null, activity: 2, goal: "maintain" };
const kcal = g => 4 * g.p + 9 * g.f + 4 * g.c;

test("модуль норм чистый: без страницы, хранилища и общего состояния", () => {
  const code = NORMS_SOURCE.replace(/\/\/.*$/gm, "");
  assert.doesNotMatch(code, /\b(document|window|localStorage|sessionStorage|state|day\(|\$\(|fetch|alert|render|today\(|new Date\(\))/);
});

test("константы в одном месте: формула, активность, цели, границы", () => {
  const N = Norms.N;
  assert.deepEqual([N.BMR_WEIGHT, N.BMR_HEIGHT, N.BMR_AGE, N.BMR_SEX], [10, 6.25, 5, { m: 5, f: -161 }]);
  assert.deepEqual(N.ACTIVITY, { 1: 1.2, 2: 1.375, 3: 1.55, 4: 1.725, 5: 1.9 });
  assert.deepEqual(N.GOALS, { loss: { delta: -0.15, protein: 1.8 }, maintain: { delta: 0, protein: 1.6 }, cut: { delta: -0.2, protein: 2.2 }, gain: { delta: 0.1, protein: 1.8 } });
  assert.deepEqual([N.MAX_DEFICIT, N.KCAL_FLOOR, N.FAT_SHARE, N.PROTEIN_BMI, N.WATER_ML_PER_KG, N.WATER_STEP, N.KCAL_STEP, N.MIN_TARGET_BMI], [0.25, { f: 1200, m: 1500 }, 0.25, 25, 30, 50, 10, 18.5]);
  assert.deepEqual([N.AGE_MIN, N.AGE_ADULT, N.AGE_MAX, N.HEIGHT, N.WEIGHT, N.TEEN_GOALS], [14, 18, 100, [120, 230], [30, 300], ["maintain", "gain"]]);
});

test("проверено вручную: мужчина 30 лет, 180 см, 80 кг, 1,55 → обмен 1780, расход 2759", () => {
  const r = Norms.calc(MAN, ON);
  assert.equal(r.bmr, 1780); assert.equal(r.tdee, 2759);
  assert.deepEqual(r.goals, { k: 2760, p: 128, f: 77, c: 389, w: 2400 }); // вода 30 × 80 = 2400
  assert.deepEqual(r.warnings, []);
});

test("проверено вручную: женщина 25 лет, 165 см, 60 кг, 1,375 → обмен 1345,25, расход ≈ 1850", () => {
  const r = Norms.calc(WOMAN, ON);
  assert.equal(r.bmr, 1345.25); assert.equal(r.tdee, 1849.71875);
  assert.deepEqual(r.goals, { k: 1850, p: 96, f: 51, c: 252, w: 1800 });
});

test("каждая цель: процент от поддерживающей и белок на кг (женщина 25 лет и мужчина 30 лет)", () => {
  const want = {
    f: { loss: { k: 1570, p: 108, f: 44, c: 186 }, maintain: { k: 1850, p: 96, f: 51, c: 252 }, cut: { k: 1480, p: 132, f: 41, c: 146 }, gain: { k: 2030, p: 108, f: 56, c: 274 } },
    m: { loss: { k: 2350, p: 144, f: 65, c: 297 }, maintain: { k: 2760, p: 128, f: 77, c: 389 }, cut: { k: 2210, p: 176, f: 61, c: 239 }, gain: { k: 3030, p: 144, f: 84, c: 425 } }
  };
  for (const [sex, base] of [["f", WOMAN], ["m", MAN]]) for (const goal of ["loss", "maintain", "cut", "gain"]) {
    const { w, ...g } = Norms.calc({ ...base, goal }, ON).goals;
    assert.deepEqual(g, want[sex][goal], sex + " " + goal);
  }
});

test("нижняя граница калорий: 1200 для женщин, 1500 для мужчин, с предупреждением", () => {
  const w = Norms.calc({ sex: "f", age: 60, ageDate: ON, height: 150, weight: 45, activity: 1, goal: "loss" }, ON); // 926,5 × 1,2 × 0,85 = 945
  assert.equal(w.goals.k, 1200); assert.ok(w.warnings.includes("floor"));
  const m = Norms.calc({ sex: "m", age: 70, ageDate: ON, height: 160, weight: 50, activity: 1, goal: "cut" }, ON);  // 1155 × 1,2 × 0,8 = 1109
  assert.equal(m.goals.k, 1500); assert.ok(m.warnings.includes("floor"));
  assert.ok(Math.abs(kcal(w.goals) - 1200) <= 2 && Math.abs(kcal(m.goals) - 1500) <= 2);
});

test("ИМТ выше 25: белок от веса при ИМТ 25 (согласовано с владельцем)", () => {
  const r = Norms.calc({ sex: "f", age: 40, ageDate: ON, height: 155, weight: 120, activity: 1, goal: "cut" }, ON);
  assert.equal(r.goals.p, 132, "2,2 × 60,06 кг, а не 2,2 × 120");
  assert.ok(r.warnings.includes("proteinBmi"));
  assert.ok(r.goals.c > 100);
  assert.deepEqual(Norms.calc(MAN, ON).warnings, [], "ИМТ 24,7 — белок от настоящего веса");
});

test("возраст 13 / 14 / 17 / 18: дети без норм, подросткам только поддержание и набор", () => {
  const at = (birthDate, goal) => Norms.calc({ ...WOMAN, birthDate, age: null, ageDate: null, goal }, ON);
  assert.deepEqual(at("2013-01-01", "maintain"), { status: "child", age: 13 });
  const t14 = at("2012-12-21", "maintain");
  assert.equal(t14.status, "ok"); assert.equal(t14.age, 14); assert.equal(t14.teen, true);
  assert.deepEqual(at("2012-12-21", "loss"), { status: "invalid", errors: ["teenGoal"] });
  assert.deepEqual(at("2009-01-01", "cut"), { status: "invalid", errors: ["teenGoal"] }, "17 лет");
  assert.equal(at("2009-01-01", "gain").teen, true);
  const a18 = at("2008-12-21", "loss");
  assert.equal(a18.age, 18); assert.equal(a18.teen, false); assert.equal(a18.status, "ok");
  assert.equal(at("2008-12-22", "loss").status, "invalid", "день рождения завтра — ещё 17");
  assert.deepEqual(Norms.goalsForAge(15), ["maintain", "gain"]);
  assert.deepEqual(Norms.goalsForAge(30), ["loss", "maintain", "cut", "gain"]);
});

test("возраст из даты ввода растёт сам: 30 лет в 2026 → 32 года в 2028", () => {
  assert.equal(Norms.ageOn(MAN, "2028-12-21"), 32);
  assert.equal(Norms.ageOn(MAN, "2028-12-20"), 31);
  assert.equal(Norms.ageOn({ birthDate: "1990-06-15" }, ON), 36);
});

test("допустимые значения: рост 120–230, вес 30–300, возраст до 100; ошибки — без расчёта", () => {
  const errs = p => Norms.check({ ...MAN, ...p }, ON);
  assert.deepEqual(errs({}), []);
  assert.deepEqual(errs({ height: 119 }), ["height"]); assert.deepEqual(errs({ height: 231 }), ["height"]); assert.deepEqual(errs({ height: 120 }), []); assert.deepEqual(errs({ height: 230 }), []);
  assert.deepEqual(errs({ weight: 29.9 }), ["weight"]); assert.deepEqual(errs({ weight: 300.1 }), ["weight"]); assert.deepEqual(errs({ weight: 30 }), []);
  assert.deepEqual(errs({ age: 101 }), ["age"]); assert.deepEqual(errs({ age: 100 }), []); assert.deepEqual(errs({ age: 30.5 }), ["age"]); assert.deepEqual(errs({ age: null }), ["age"]);
  assert.deepEqual(errs({ birthDate: "2027-01-01" }), ["birthDate"], "дата в будущем");
  assert.deepEqual(errs({ target: 20 }), ["target"]);
  assert.deepEqual(errs({ sex: "", activity: 9, goal: "x" }), ["sex", "activity", "goal"]);
  assert.deepEqual(errs({ height: NaN, weight: null }), ["height", "weight"]);
  assert.equal(Norms.calc({ ...MAN, height: 300 }, ON).status, "invalid");
});

test("целевой вес ниже ИМТ 18,5 — предупреждение, не запрет", () => {
  const r = Norms.calc({ ...WOMAN, target: 50 }, ON); // 18,5 × 1,65² = 50,4 кг
  assert.equal(r.status, "ok"); assert.equal(r.minTarget, 50.4); assert.ok(r.warnings.includes("targetBmi"));
  assert.deepEqual(Norms.calc({ ...WOMAN, target: 51 }, ON).warnings, []);
});

test("на всех допустимых данных: калории и БЖУ сходятся (±2 ккал), углеводы > 0, граница и −25% соблюдены", () => {
  let n = 0;
  for (const sex of ["f", "m"]) for (const age of [14, 17, 18, 30, 60, 100]) for (const height of [120, 150, 175, 200, 230])
    for (const weight of [30, 45, 70, 100, 150, 220, 300]) for (const activity of [1, 2, 3, 4, 5]) for (const goal of ["loss", "maintain", "cut", "gain"]) {
      const r = Norms.calc({ sex, age, ageDate: ON, height, weight, activity, goal }, ON);
      if (age < 18 && (goal === "loss" || goal === "cut")) { assert.equal(r.status, "invalid"); continue; }
      const g = r.goals, ctx = JSON.stringify({ sex, age, height, weight, activity, goal, g });
      assert.ok(Math.abs(kcal(g) - g.k) <= 2, ctx);
      assert.ok(g.c > 0 && !r.warnings.includes("carbs"), ctx);
      assert.ok(g.k >= Norms.N.KCAL_FLOOR[sex], ctx);
      assert.ok(r.warnings.includes("floor") || g.k >= r.tdee * 0.75 - 5, ctx);
      assert.ok(g.k % 10 === 0 && [g.p, g.f, g.c].every(Number.isInteger) && g.w % 50 === 0, ctx);
      n++;
    }
  assert.ok(n > 3000, String(n));
});

test("ручные цели: предупреждение, если калории и БЖУ расходятся больше допуска", () => {
  assert.equal(Norms.mismatch({ k: 2300, p: 210, f: 70, c: 208 }), 0, "цели по умолчанию сходятся (2302)");
  assert.equal(Norms.mismatch({ k: 2000, p: 100, f: 100, c: 100 }), 300, "400 + 900 + 400 = 1700 ккал против 2000");
  assert.equal(Norms.mismatch({ k: 2300, p: 210, f: 70, c: 213 }), 0, "22 ккал при 2300 — в пределах 2%");
  assert.equal(Norms.mismatch({ k: 400, p: 30, f: 10, c: 40 }), 30, "370 против 400: больше 10 ккал");
  assert.equal(Norms.mismatch({ k: 400, p: 30, f: 10, c: 45 }), 0, "ровно 10 ккал — ещё в допуске");
});

test("цели на дату: до и после смены целей, до первой записи, без истории", () => {
  const h0 = [{ from: "2026-12-01", k: 2100, p: 160, f: 70, c: 210, w: 2500, target: 89, source: "manual" }];
  const h1 = Norms.addRecord(h0, { k: 1850, p: 96, f: 51, c: 252, w: 1800, target: 55 }, "2026-12-10", "profile");
  assert.equal(h1.length, 2);
  assert.equal(Norms.goalsOn(h1, null, "2026-12-09").k, 2100, "день до смены");
  assert.equal(Norms.goalsOn(h1, null, "2026-12-10").k, 1850, "день смены");
  assert.equal(Norms.goalsOn(h1, null, "2027-01-01").k, 1850);
  assert.equal(Norms.goalsOn(h1, null, "2026-11-01").k, 2100, "до первой записи — первая запись");
  assert.equal(Norms.recordOn(h1, "2026-12-10").source, "profile");
  const h2 = Norms.addRecord(h1, { k: 1900, p: 100, f: 50, c: 260, w: 1800, target: 55 }, "2026-12-10", "manual");
  assert.deepEqual(h2.map(r => [r.from, r.k, r.source]), [["2026-12-01", 2100, "manual"], ["2026-12-10", 1900, "manual"]], "та же дата — запись заменяется");
  assert.deepEqual(Norms.goalsOn([], { k: 1 }, ON), { k: 1 });
  assert.deepEqual(Norms.goalsOn([{ from: "x" }, null], { k: 1 }, ON), { k: 1 }, "неверные записи пропускаются");
  assert.deepEqual(h0[0].k, 2100, "исходный список не меняется");
});
