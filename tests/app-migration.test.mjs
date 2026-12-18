// Data schema version and migrations (1.16.13). Synthetic data only.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { launch, openApp, stored, storageKeys } from "./helpers/app.mjs";
import { V0, V1 } from "./helpers/fixtures.mjs";

let browser;
before(async () => { browser = await launch(); });
after(async () => { await browser.close(); });
const premigrateKeys = keys => keys.filter(k => k.startsWith("protocol-v1-premigrate-"));
// Showing a date creates an empty day in memory (existing behaviour, see the audit): ignore it.
function withoutEmptyDays(x) {
  const days = Object.fromEntries(Object.entries(x.days).filter(([k, d]) => k in V0.days || d.food.length || d.water || d.done.length || d.weight !== null));
  return { ...x, days };
}

test("реестр миграций: текущая версия 1, одна миграция 0 → 1", async () => {
  const a = await openApp(browser);
  assert.deepEqual(await a.page.evaluate(() => [SCHEMA1613, MIGRATIONS1613.length, typeof MIGRATIONS1613[0]]), [1, 1, "function"]);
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
  const r = await a.page.evaluate(v0 => { const copy = JSON.stringify(v0); const m = migrate1613(v0); return { m, untouched: JSON.stringify(v0) === copy }; }, V0);
  assert.deepEqual(r.m, V1);
  assert.equal(r.untouched, true, "исходный объект не изменён");
  assert.equal(Object.keys(r.m)[0], "schemaVersion");
  // entries keep their absent fields: no unit, no meal, no per100 were invented
  const oats = r.m.days["2026-12-01"].food[0];
  assert.deepEqual(Object.keys(oats).sort(), ["c", "f", "k", "name", "p"]);
  assert.equal("meal" in r.m.favorites[0], false);
  assert.deepEqual(r.m.supp[0], V0.supp[0]);
  await a.close();
});

test("миграция повторяема: второй запуск ничего не меняет", async () => {
  const a = await openApp(browser);
  const r = await a.page.evaluate(v0 => {
    const once = migrate1613(v0), twice = migrate1613(once);
    const step = MIGRATIONS1613[0](JSON.parse(JSON.stringify(v0))), step2 = MIGRATIONS1613[0](JSON.parse(JSON.stringify(step)));
    return [JSON.stringify(once) === JSON.stringify(twice), JSON.stringify(step) === JSON.stringify(step2)];
  }, V0);
  assert.deepEqual(r, [true, true]);
  await a.close();
});

test("неизвестная новая версия и не данные PROTOCOL не мигрируются (null)", async () => {
  const a = await openApp(browser);
  assert.deepEqual(await a.page.evaluate(() => [migrate1613({ schemaVersion: 2, goals: {} }), migrate1613([]), migrate1613(null), migrate1613({ schemaVersion: "x" })]), [null, null, null, null]);
  await a.close();
});

test("расчёты на данных после миграции дают те же числа, что и до неё", async () => {
  const a = await openApp(browser);
  const r = await a.page.evaluate(v0 => {
    const m = migrate1613(v0), out = [];
    for (const d of Object.keys(v0.days)) {
      const before = v0.days[d].food || [], after = m.days[d].food;
      out.push(JSON.stringify(sum16(before)) === JSON.stringify(sum16(after)));
      out.push(JSON.stringify(before.map(x => foodBase13(x))) === JSON.stringify(after.map(x => foodBase13(x))));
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
  assert.deepEqual(await stored(a.page), V1);
  assert.deepEqual(withoutEmptyDays(await a.page.evaluate(() => state)), V1);
  assert.deepEqual(a.dialogs, []); assert.deepEqual(a.errors, []);
  await a.page.reload(); await a.page.waitForFunction(() => document.getElementById("view").children.length > 0);
  assert.equal(premigrateKeys(await storageKeys(a.page)).length, 1, "повторный запуск не делает новую копию");
  assert.deepEqual(await stored(a.page), V1, "повторный запуск ничего не меняет");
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

test("чистый запуск: ничего не записывается до первого сохранения; потом сохраняется версия 1", async () => {
  const a = await openApp(browser);
  assert.deepEqual(await storageKeys(a.page), []);
  assert.equal(await a.page.evaluate(() => state.schemaVersion), 1);
  await a.page.click("text=+250 мл");
  const s = await stored(a.page);
  assert.equal(s.schemaVersion, 1);
  assert.equal(Object.values(s.days)[0].water, 250);
  assert.deepEqual(a.dialogs, []); assert.deepEqual(a.errors, []);
  await a.close();
});

test("данные версии 1 при запуске не меняются и копия не создаётся", async () => {
  const raw = JSON.stringify(V1);
  const a = await openApp(browser, { seed: raw });
  assert.equal(await a.page.evaluate(() => localStorage.getItem("protocol-v1")), raw);
  assert.deepEqual(premigrateKeys(await storageKeys(a.page)), []);
  await a.close();
});

test("данные новее приложения: не трогаются, приложение предупреждает", async () => {
  const raw = JSON.stringify({ ...V1, schemaVersion: 2, futureField: [1] });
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
  assert.deepEqual(await stored(a.page), V1);
  await a.close();
});

test("импорт файла версии 1: данные как в файле", async () => {
  const a = await openApp(browser);
  assert.deepEqual(await importFile(a, V1), ["confirm: Замінити всі поточні дані резервною копією?"]);
  assert.deepEqual(await stored(a.page), V1);
  await a.close();
});

test("импорт файла неизвестной новой версии: отказ с понятным сообщением, данные не меняются", async () => {
  const a = await openApp(browser, { seed: V1 });
  assert.deepEqual(await importFile(a, { ...V1, schemaVersion: 2 }), ["alert: Цю резервну копію створено новішою версією PROTOCOL. Онови застосунок і спробуй ще раз. Поточні дані не змінено."]);
  assert.deepEqual(await stored(a.page), V1);
  await a.close();
});

test("импорт: повреждённый файл и неправильное поле версии отклоняются как раньше", async () => {
  const a = await openApp(browser, { seed: V1 });
  for (const bad of ["{not json", JSON.stringify({ ...V1, schemaVersion: "1" }), JSON.stringify({ ...V0, foods: [{ name: "x", k: "1" }] }), "[]"])
    assert.deepEqual(await importFile(a, bad), ["alert: Некоректний файл резервної копії."], bad.slice(0, 40));
  assert.deepEqual(await stored(a.page), V1);
  await a.close();
});

test("импорт: отказ в подтверждении ничего не меняет", async () => {
  const a = await openApp(browser, { seed: V1, confirm: false });
  await importFile(a, { ...V0, goals: { k: 1, p: 1, f: 1, c: 1 } });
  assert.deepEqual(await stored(a.page), V1);
  await a.close();
});

test("экспорт содержит schemaVersion и все данные", async () => {
  const a = await openApp(browser, { seed: V0 });
  await a.page.evaluate(() => { setTab(3); openCabinet163("data"); });
  const [dl] = await Promise.all([a.page.waitForEvent("download"), a.page.click("text=Експортувати дані")]);
  assert.match(dl.suggestedFilename(), /^protocol-\d{4}-\d\d-\d\d\.json$/);
  const data = JSON.parse(await (await import("node:fs/promises")).readFile(await dl.path(), "utf8"));
  assert.deepEqual(withoutEmptyDays(data), V1, "как раньше, в экспорт попадает и пустой сегодняшний день");
  await a.close();
});
