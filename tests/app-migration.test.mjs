// Data schema version and migrations (1.16.13). Synthetic data only.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { launch, openApp, stored, storageKeys } from "./helpers/app.mjs";
import { V0, V1, V2, V3, V4 } from "./helpers/fixtures.mjs";

let browser;
before(async () => { browser = await launch(); });
after(async () => { await browser.close(); });
const premigrateKeys = keys => keys.filter(k => k.startsWith("protocol-v1-premigrate-"));
// Showing a date creates an empty day in memory (existing behaviour, see the audit): ignore it.
function withoutEmptyDays(x) {
  const days = Object.fromEntries(Object.entries(x.days).filter(([k, d]) => k in V0.days || d.food.length || d.water || d.done.length || d.weight !== null));
  return { ...x, days };
}

test("реестр миграций: текущая версия 4, миграции 0 → 1, 1 → 2, 2 → 3 и 3 → 4", async () => {
  const a = await openApp(browser);
  assert.deepEqual(await a.page.evaluate(() => [SCHEMA1613, MIGRATIONS1613.length, typeof MIGRATIONS1613[0]]), [4, 4, "function"]);
  await a.close();
});

test("schemaOf1613: нет поля = 0, неправильное поле или не данные PROTOCOL = -1", async () => {
  const a = await openApp(browser);
  const r = await a.page.evaluate(() => [{}, { schemaVersion: 0 }, { schemaVersion: 1 }, { schemaVersion: 7 }, { schemaVersion: "1" }, { schemaVersion: -1 }, { schemaVersion: 1.5 }, [], null, 5, "x"].map(schemaOf1613));
  assert.deepEqual(r, [0, 0, 1, 7, -1, -1, -1, -1, -1, -1, -1]);
  await a.close();
});

test("миграция 0 → 1: данные не теряются, добавлены только недостающие поля", async () => {
  const a = await openApp(browser);
  const step = await a.page.evaluate(v0 => MIGRATIONS1613[0](JSON.parse(JSON.stringify(v0))), V0);
  const { schemaVersion, ...v1 } = V1;
  assert.deepEqual(step, v1);
  await a.close();
});

test("миграции 0 → 4 подряд: данные не теряются, добавлены только недостающие поля, per100, профиль, история целей и источник", async () => {
  const a = await openApp(browser);
  const r = await a.page.evaluate(v0 => { const copy = JSON.stringify(v0); const m = migrate1613(v0); return { m, untouched: JSON.stringify(v0) === copy }; }, V0);
  assert.deepEqual(r.m, V4);
  assert.equal(r.untouched, true, "исходный объект не изменён");
  assert.equal(Object.keys(r.m)[0], "schemaVersion");
  // entries keep their absent fields: no unit, no meal, no per100 were invented (only the source, 1.16.18)
  const oats = r.m.days["2026-12-01"].food[0];
  assert.deepEqual(Object.keys(oats).sort(), ["c", "f", "k", "name", "p", "source"]);
  assert.equal("meal" in r.m.favorites[0], false);
  assert.deepEqual(r.m.supp[0], V0.supp[0]);
  await a.close();
});

test("миграция повторяема: второй запуск ничего не меняет", async () => {
  const a = await openApp(browser);
  const r = await a.page.evaluate(v0 => {
    const once = migrate1613(v0), twice = migrate1613(once);
    const again = (i, x) => { const a1 = MIGRATIONS1613[i](JSON.parse(JSON.stringify(x))); return JSON.stringify(a1) === JSON.stringify(MIGRATIONS1613[i](JSON.parse(JSON.stringify(a1)))); };
    return [JSON.stringify(once) === JSON.stringify(twice), again(0, v0), again(1, once), again(2, once), again(3, once)];
  }, V0);
  assert.deepEqual(r, [true, true, true, true, true]);
  await a.close();
});

test("неизвестная новая версия и не данные PROTOCOL не мигрируются (null)", async () => {
  const a = await openApp(browser);
  assert.deepEqual(await a.page.evaluate(() => [migrate1613({ schemaVersion: 5, goals: {} }), migrate1613([]), migrate1613(null), migrate1613({ schemaVersion: "x" })]), [null, null, null, null]);
  await a.close();
});

test("расчёты на данных после миграции дают те же числа, что и до неё", async () => {
  const a = await openApp(browser);
  const r = await a.page.evaluate(v0 => {
    const m = migrate1613(v0), out = [];
    for (const d of Object.keys(v0.days)) {
      const before = v0.days[d].food || [], after = m.days[d].food;
      out.push(JSON.stringify(sum16(before)) === JSON.stringify(sum16(after)));
      // the base for editing: the same numbers and mode (parts only gain per100, their numbers stay)
      const nums = list => JSON.stringify(list.map(x => { const b = foodBase13(x); return [b.mode, b.k, b.p, b.f, b.c]; }));
      out.push(nums(before) === nums(after));
    }
    return out;
  }, V0);
  assert.ok(r.every(Boolean), JSON.stringify(r));
  await a.close();
});

test("запуск с данными версии 0: сырая копия сохранена, данные мигрированы и записаны", async () => {
  const raw = JSON.stringify(V0);
  const a = await openApp(browser, { seed: raw });
  const keys = premigrateKeys(await storageKeys(a.page));
  assert.equal(keys.length, 1);
  assert.match(keys[0], /^protocol-v1-premigrate-\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/);
  assert.equal(await a.page.evaluate(k => localStorage.getItem(k), keys[0]), raw, "копия — точная сырая строка");
  assert.deepEqual(await stored(a.page), V4);
  assert.deepEqual(withoutEmptyDays(await a.page.evaluate(() => state)), V4);
  assert.deepEqual(a.dialogs, []); assert.deepEqual(a.errors, []);
  await a.page.reload(); await a.page.waitForFunction(() => document.getElementById("view").children.length > 0);
  assert.equal(premigrateKeys(await storageKeys(a.page)).length, 1, "повторный запуск не делает новую копию");
  assert.deepEqual(await stored(a.page), V4, "повторный запуск ничего не меняет");
  await a.close();
});

test("хранится не больше 3 последних копий перед миграцией", async () => {
  const extraStorage = Object.fromEntries(["2026-01-01", "2026-02-01", "2026-03-01", "2026-04-01"].map(d => ["protocol-v1-premigrate-" + d + "T00:00:00.000Z", "{}"]));
  const a = await openApp(browser, { seed: V0, extraStorage });
  const keys = premigrateKeys(await storageKeys(a.page));
  assert.equal(keys.length, 3);
  assert.deepEqual(keys.slice(0, 2), ["protocol-v1-premigrate-2026-03-01T00:00:00.000Z", "protocol-v1-premigrate-2026-04-01T00:00:00.000Z"]);
  assert.equal(await a.page.evaluate(k => localStorage.getItem(k), keys[2]), JSON.stringify(V0), "самая новая — сегодняшняя");
  await a.close();
});

test("копию сохранить не удалось: миграции нет, данные не тронуты, сообщение по-украински", async () => {
  const raw = JSON.stringify(V0);
  const a = await openApp(browser, { seed: raw, failPremigrate: true });
  await a.page.waitForTimeout(100);
  assert.equal(await a.page.evaluate(() => localStorage.getItem("protocol-v1")), raw, "в хранилище та же строка");
  assert.deepEqual(premigrateKeys(await storageKeys(a.page)), []);
  assert.deepEqual(withoutEmptyDays(await a.page.evaluate(() => state)), V0, "приложение работает со старыми данными как раньше");
  assert.deepEqual(a.dialogs, ["alert: Не вдалося зберегти резервну копію перед оновленням формату даних. Дані не змінено. Звільни місце на пристрої або експортуй дані в «Мої дані» та перезапусти PROTOCOL."]);
  assert.deepEqual(a.errors, []);
  await a.close();
});

test("чистый запуск: ничего не записывается до первого сохранения; знакомство, «Пропустити» сохраняет версию 4", async () => {
  const a = await openApp(browser);
  assert.deepEqual(await storageKeys(a.page), []);
  assert.equal(await a.page.evaluate(() => state.schemaVersion), 4);
  assert.equal(await a.page.locator("#view h2").textContent(), "Знайомство");
  await a.page.click("text=Пропустити, налаштую пізніше");
  let s = await stored(a.page);
  assert.equal(s.schemaVersion, 4);
  assert.equal(s.profile, null);
  assert.deepEqual(s.goals, { k: 2300, p: 210, f: 70, c: 208, w: 2500, target: 89 }, "цели по умолчанию, как раньше");
  await a.page.click("text=+250 мл");
  s = await stored(a.page);
  assert.equal(Object.values(s.days)[0].water, 250);
  await a.page.reload(); await a.page.waitForFunction(() => document.getElementById("view").children.length > 0);
  assert.equal(await a.page.locator("#view h2").textContent(), "Твій день", "знакомство больше не показывается");
  assert.deepEqual(a.dialogs, []); assert.deepEqual(a.errors, []);
  await a.close();
});

test("данные версии 1 при запуске переводятся в версию 4 с копией перед миграцией", async () => {
  const raw = JSON.stringify(V1);
  const a = await openApp(browser, { seed: raw });
  const keys = premigrateKeys(await storageKeys(a.page));
  assert.equal(keys.length, 1);
  assert.equal(await a.page.evaluate(k => localStorage.getItem(k), keys[0]), raw);
  assert.deepEqual(await stored(a.page), V4);
  await a.close();
});

test("данные версии 2 при запуске переводятся в версию 4 с копией перед миграцией", async () => {
  const raw = JSON.stringify(V2);
  const a = await openApp(browser, { seed: raw });
  const keys = premigrateKeys(await storageKeys(a.page));
  assert.equal(keys.length, 1);
  assert.equal(await a.page.evaluate(k => localStorage.getItem(k), keys[0]), raw);
  assert.deepEqual(await stored(a.page), V4);
  await a.close();
});

test("данные версии 3 при запуске переводятся в версию 4 с копией перед миграцией", async () => {
  const raw = JSON.stringify(V3);
  const a = await openApp(browser, { seed: raw });
  const keys = premigrateKeys(await storageKeys(a.page));
  assert.equal(keys.length, 1);
  assert.equal(await a.page.evaluate(k => localStorage.getItem(k), keys[0]), raw);
  assert.deepEqual(await stored(a.page), V4);
  await a.close();
});

test("данные версии 4 при запуске не меняются и копия не создаётся", async () => {
  const raw = JSON.stringify(V4);
  const a = await openApp(browser, { seed: raw });
  assert.equal(await a.page.evaluate(() => localStorage.getItem("protocol-v1")), raw);
  assert.deepEqual(premigrateKeys(await storageKeys(a.page)), []);
  await a.close();
});

test("данные новее приложения: не трогаются, приложение предупреждает", async () => {
  const raw = JSON.stringify({ ...V4, schemaVersion: 5, futureField: [1] });
  const a = await openApp(browser, { seed: raw });
  await a.page.waitForTimeout(100);
  assert.equal(await a.page.evaluate(() => localStorage.getItem("protocol-v1")), raw);
  assert.deepEqual(premigrateKeys(await storageKeys(a.page)), []);
  assert.deepEqual(a.dialogs, ["alert: Дані створено новішою версією PROTOCOL. Онови застосунок, щоб нічого не втратити."]);
  assert.deepEqual(a.errors, []);
  await a.close();
});

async function importFile(a, content) {
  await a.page.evaluate(() => { setTab(3); openCabinet163("data"); });
  const n = a.dialogs.length;
  await a.page.setInputFiles("#import", { name: "backup.json", mimeType: "application/json", buffer: Buffer.from(typeof content === "string" ? content : JSON.stringify(content)) });
  await a.page.waitForFunction(() => true);
  for (let i = 0; i < 50 && a.dialogs.length === n; i++) await a.page.waitForTimeout(20);
  return a.dialogs.slice(n);
}

test("импорт старого файла (версия 0): мигрируется и заменяет данные", async () => {
  const a = await openApp(browser);
  assert.deepEqual(await importFile(a, V0), ["confirm: Замінити всі поточні дані резервною копією?"]);
  assert.deepEqual(await stored(a.page), V4);
  await a.close();
});

test("импорт файла версии 1: мигрируется до версии 4", async () => {
  const a = await openApp(browser);
  assert.deepEqual(await importFile(a, V1), ["confirm: Замінити всі поточні дані резервною копією?"]);
  assert.deepEqual(await stored(a.page), V4);
  await a.close();
});

test("импорт файла версии 2: мигрируется до версии 4", async () => {
  const a = await openApp(browser);
  assert.deepEqual(await importFile(a, V2), ["confirm: Замінити всі поточні дані резервною копією?"]);
  assert.deepEqual(await stored(a.page), V4);
  await a.close();
});

test("импорт файла версии 3: мигрируется до версии 4", async () => {
  const a = await openApp(browser);
  assert.deepEqual(await importFile(a, V3), ["confirm: Замінити всі поточні дані резервною копією?"]);
  assert.deepEqual(await stored(a.page), V4);
  await a.close();
});

test("импорт файла версии 4: данные как в файле", async () => {
  const a = await openApp(browser);
  assert.deepEqual(await importFile(a, V4), ["confirm: Замінити всі поточні дані резервною копією?"]);
  assert.deepEqual(await stored(a.page), V4);
  await a.close();
});

test("импорт файла неизвестной новой версии: отказ с понятным сообщением, данные не меняются", async () => {
  const a = await openApp(browser, { seed: V3 });
  assert.deepEqual(await importFile(a, { ...V4, schemaVersion: 5 }), ["alert: Цю резервну копію створено новішою версією PROTOCOL. Онови застосунок і спробуй ще раз. Поточні дані не змінено."]);
  assert.deepEqual(await stored(a.page), V4);
  await a.close();
});

test("импорт: повреждённый файл и неправильное поле версии отклоняются как раньше", async () => {
  const a = await openApp(browser, { seed: V3 });
  for (const bad of ["{not json", JSON.stringify({ ...V1, schemaVersion: "1" }), JSON.stringify({ ...V0, foods: [{ name: "x", k: "1" }] }), "[]"])
    assert.deepEqual(await importFile(a, bad), ["alert: Некоректний файл резервної копії."], bad.slice(0, 40));
  assert.deepEqual(await stored(a.page), V4);
  await a.close();
});

test("импорт: отказ в подтверждении ничего не меняет", async () => {
  const a = await openApp(browser, { seed: V3, confirm: false });
  await importFile(a, { ...V0, goals: { k: 1, p: 1, f: 1, c: 1 } });
  assert.deepEqual(await stored(a.page), V4);
  await a.close();
});

test("экспорт содержит schemaVersion и все данные", async () => {
  const a = await openApp(browser, { seed: V0 });
  await a.page.evaluate(() => { setTab(3); openCabinet163("data"); });
  const [dl] = await Promise.all([a.page.waitForEvent("download"), a.page.click("text=Експортувати дані")]);
  assert.match(dl.suggestedFilename(), /^protocol-\d{4}-\d\d-\d\d\.json$/);
  const data = JSON.parse(await (await import("node:fs/promises")).readFile(await dl.path(), "utf8"));
  assert.deepEqual(withoutEmptyDays(data), V4, "как раньше, в экспорт попадает и пустой сегодняшний день");
  await a.close();
});

// ---- Migration 1 → 2 on a long synthetic history (70 days, varied records), 1.16.14.
function history70() {
  let s = 20261218; const r = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
  const val = (max, dp) => Number((r() * max).toFixed(dp));
  const one = (meal) => {
    const kind = Math.floor(r() * 7), grams = val(400, kind % 2 ? 1 : 0) || 50;
    const e = { name: "Продукт " + Math.floor(r() * 1000), meal, k: val(700, 2), p: val(40, 2), f: val(30, 2), c: val(80, 2) };
    if (kind === 0) Object.assign(e, { grams, unit: "g", per100: { k: val(500, 1), p: val(30, 1), f: val(30, 1), c: val(70, 1) } }); // per100 already there
    if (kind === 1) Object.assign(e, { grams, unit: "g", mode: "portion" });                           // portion with weight → per100 added
    if (kind === 2) Object.assign(e, { grams, unit: "ml" });                                            // ml
    if (kind === 3) Object.assign(e, { mode: "portion" });                                              // no weight → nothing to add
    if (kind === 4) Object.assign(e, { grams: String(grams), k: String(e.k) });                          // numbers saved as text by an old version
    if (kind === 5) Object.assign(e, { grams, unit: "g", mode: "100" });                                // mode 100 without per100 → left as is
    if (kind === 6) {                                                                                   // dish of parts
      const a = { name: "Частина А", meal, k: val(300, 2), p: val(20, 2), f: val(20, 2), c: val(40, 2), grams: val(200, 1) || 10, unit: "g" };
      const b = { name: "Частина Б", meal, k: val(300, 2), p: val(20, 2), f: val(20, 2), c: val(40, 2), grams: val(200, 1) || 10, unit: "g" };
      const t = Object.fromEntries(["k", "p", "f", "c"].map(k => [k, Number((a[k] + b[k]).toFixed(2))]));
      return { name: "Страва", meal, mode: "portion", estimated: false, parts168: [a, b], ...t, unit: "g", grams: Number((a.grams + b.grams).toFixed(1)) };
    }
    return e;
  };
  const x = structuredClone(V1);
  for (let i = 0; i < 70; i++) {
    const d = new Date(Date.UTC(2026, 6, 1 + i)).toISOString().slice(0, 10);
    const food = Array.from({ length: 1 + Math.floor(r() * 7) }, () => one(["Сніданок", "Обід", "Вечеря", "Перекус"][Math.floor(r() * 4)]));
    if (i % 10 === 3) food.push({ name: "Без чисел", k: null, p: "", f: undefined, c: 0 });
    x.days[d] = { food, water: 250 * (i % 9), done: [], weight: i % 3 ? null : 80 + i / 10 };
  }
  x.favorites = [one("Обід"), one("Обід"), { name: "Кава", k: 2, p: 0.1, f: 0, c: 0.3, mode: "portion", grams: "" }];
  x.foods.push(one("Обід"), one("Обід"));
  return JSON.parse(JSON.stringify(x));
}

test("миграция 1 → 2 на 70 днях: итоги каждого дня те же, числа записей те же, повторный запуск ничего не меняет", async () => {
  const v1 = history70();
  assert.ok(Object.keys(v1.days).length >= 60);
  const raw = JSON.stringify(v1);
  const a = await openApp(browser, { seed: raw });
  const r = await a.page.evaluate(raw => {
    const before = JSON.parse(raw), after = JSON.parse(localStorage.getItem("protocol-v1"));
    const dayTotals = x => Object.fromEntries(Object.entries(x.days).map(([d, v]) => [d, JSON.stringify(sum16(v.food || []))]));
    const numbers = x => JSON.stringify(Object.values(x.days).map(v => (v.food || []).map(e => [e.k, e.p, e.f, e.c, e.grams, e.mode, e.unit, (e.parts168 || []).map(p => [p.k, p.p, p.f, p.c, p.grams])])));
    // the days as the app shows them: Головна and Щоденник use totals() of the chosen date
    const shown = Object.keys(after.days).map(d => { date = d; return JSON.stringify(totals()); });
    // 2 → 3: every past day keeps the goals it had (before: one set of goals for all days)
    const goalsSame = Object.keys(after.days).every(d => JSON.stringify(goalsOn1615(d)) === JSON.stringify(before.goals));
    return { schema: after.schemaVersion, before: dayTotals(before), after: dayTotals(after), numbersSame: numbers(before) === numbers(after),
      shown, goalsSame, history: after.goalHistory, again: JSON.stringify(migrate1613(JSON.parse(JSON.stringify(after)))) === JSON.stringify(after), stored: after,
      premigrate: Object.keys(localStorage).filter(k => k.startsWith("protocol-v1-premigrate-")).map(k => localStorage.getItem(k)) };
  }, raw);
  assert.equal(r.schema, 4);
  assert.deepEqual(r.after, r.before, "итоги всех прошлых дней");
  assert.deepEqual(r.shown, Object.values(r.before).map(t => { const { k, p, f, c } = JSON.parse(t); return JSON.stringify({ k, p, f, c }); }), "totals() показывает те же итоги");
  assert.ok(r.numbersSame, "калории, БЖВ, вес, режим и единицы записей не изменились");
  assert.ok(r.again, "повторный запуск ничего не меняет");
  assert.ok(r.goalsSame, "цели каждого прошлого дня те же");
  assert.deepEqual(r.history, [{ from: "2026-07-01", ...v1.goals, source: "manual" }], "первая запись — с самой ранней даты");
  assert.deepEqual(r.premigrate, [raw], "копия перед миграцией = исходная строка");
  // per100 was added only where it can be computed, and it gives back the stored portion
  let added = 0;
  const check = e => {
    if (Array.isArray(e.parts168) && e.parts168.length > 1) { assert.equal(e.per100, undefined); e.parts168.forEach(check); return; }
    if (!e.per100Auto) return;
    added++;
    for (const k of ["k", "p", "f", "c"]) assert.ok(Math.abs(e.per100[k] * Number(e.grams) / 100 - (Number(e[k]) || 0)) < 1e-9, e.name);
  };
  for (const d of Object.values(r.stored.days)) d.food.forEach(check);
  r.stored.favorites.forEach(check); r.stored.foods.forEach(check);
  assert.ok(added > 50, "добавлено per100: " + added);
  for (const d of Object.values(r.stored.days)) for (const e of d.food) {
    if (!(Number(e.grams) > 0) || e.mode === "100") assert.equal(e.per100Auto, undefined, "без веса или «на 100 г» — ничего не добавлено");
  }
  assert.deepEqual(a.errors, []);
  await a.close();
});

test("миграция 1 → 2: копию сохранить не удалось — данные версии 1 не тронуты", async () => {
  const raw = JSON.stringify(history70());
  const a = await openApp(browser, { seed: raw, failPremigrate: true });
  await a.page.waitForTimeout(100);
  assert.equal(await a.page.evaluate(() => localStorage.getItem("protocol-v1")), raw);
  assert.deepEqual(premigrateKeys(await storageKeys(a.page)), []);
  assert.equal(a.dialogs.length, 1);
  assert.deepEqual(a.errors, []);
  await a.close();
});

test("миграция 2 → 3: копию сохранить не удалось — данные версии 2 не тронуты", async () => {
  const raw = JSON.stringify(V2);
  const a = await openApp(browser, { seed: raw, failPremigrate: true });
  await a.page.waitForTimeout(100);
  assert.equal(await a.page.evaluate(() => localStorage.getItem("protocol-v1")), raw);
  assert.deepEqual(premigrateKeys(await storageKeys(a.page)), []);
  assert.equal(a.dialogs.length, 1);
  assert.equal(await a.page.evaluate(() => goalsOn1615("2026-12-01").k), 2100, "старые данные без истории — цели берутся как раньше");
  assert.deepEqual(a.errors, []);
  await a.close();
});

test("миграция 2 → 3: итоги и цели прошлых дней до и после совпадают; повторный запуск ничего не меняет", async () => {
  const a = await openApp(browser);
  const r = await a.page.evaluate(v2 => {
    const m = MIGRATIONS1613[2](JSON.parse(JSON.stringify(v2))); // the step 2 → 3 alone (3 → 4 adds `source`)
    const out = Object.keys(v2.days).map(d => [JSON.stringify(sum16(v2.days[d].food)) === JSON.stringify(sum16(m.days[d].food)),
      JSON.stringify(Norms1615.goalsOn(m.goalHistory, null, d)) === JSON.stringify(v2.goals)]);
    const step = MIGRATIONS1613[2](JSON.parse(JSON.stringify(m)));
    return { out, again: JSON.stringify(step) === JSON.stringify(m), days: JSON.stringify(m.days) === JSON.stringify(v2.days) };
  }, V2);
  assert.deepEqual(r.out, Object.keys(V2.days).map(() => [true, true]));
  assert.equal(r.again, true); assert.equal(r.days, true, "дни не меняются");
  await a.close();
});
