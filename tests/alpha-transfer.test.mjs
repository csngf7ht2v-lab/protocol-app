// Moving data between the two installed apps (PROTOCOL 1.16.18 and PROTOCOL α) by a JSON file:
// «Експортувати дані» in one, «Імпортувати резервну копію» in the other. On iPhone each app on the Home Screen
// has its own storage, so this is the way to move data between them. Each app here runs in its own browser
// context (separate storage), like two installed apps. Synthetic data only.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { launch, openApp, stored } from "./helpers/app.mjs";
import { V3, V4 } from "./helpers/fixtures.mjs";

// The app adds an empty record for the day on screen (as before); it carries no data.
const clean = x => { x = structuredClone(x); for (const [k, d] of Object.entries(x.days)) if (!d.food.length && !d.water && !d.done.length && d.weight === null && !(k in V4.days)) delete x.days[k]; return x; };
let browser;
before(async () => { browser = await launch(); });
after(async () => { await browser.close(); });

async function exportFrom(a) {
  await a.page.evaluate(() => { setTab(3); openCabinet163("data"); });
  const [dl] = await Promise.all([a.page.waitForEvent("download"), a.page.click("text=Експортувати дані")]);
  return { name: dl.suggestedFilename(), text: await readFile(await dl.path(), "utf8") };
}
async function importInto(a, file) {
  await a.page.evaluate(() => { setTab(3); openCabinet163("data"); });
  await a.page.setInputFiles("#import", { name: file.name, mimeType: "application/json", buffer: Buffer.from(file.text) });
  await a.page.waitForTimeout(200);
}

test("1.16.18 → α: экспорт в рабочей версии, импорт в alpha; данные те же, рабочая версия не меняется", async () => {
  const prod = await openApp(browser, { seed: V4 });
  const file = await exportFrom(prod);
  assert.match(file.name, /^protocol-\d{4}-\d{2}-\d{2}\.json$/);
  assert.deepEqual(clean(JSON.parse(file.text)), V4);
  const alpha = await openApp(browser, { app: "alpha" });
  await importInto(alpha, file);
  assert.deepEqual(clean(await stored(alpha.page)), V4);
  assert.ok(alpha.dialogs.some(d => /Замінити всі поточні дані резервною копією/.test(d)));
  await alpha.page.evaluate(() => setTab(0));
  assert.match(await alpha.page.textContent("#view"), /Щоденник/);
  assert.deepEqual(clean(await stored(prod.page)), V4, "рабочая версия не изменилась");
  assert.deepEqual([...prod.errors, ...alpha.errors], []);
  await prod.close(); await alpha.close();
});

test("α → 1.16.18: экспорт из alpha открывается в рабочей версии (тот же формат 4)", async () => {
  const alpha = await openApp(browser, { app: "alpha", seed: V4 });
  await alpha.page.evaluate(() => { changeDate("2026-12-02"); water(250); });
  const file = await exportFrom(alpha);
  const x = JSON.parse(file.text);
  assert.equal(x.schemaVersion, 4);
  assert.equal(x.days["2026-12-02"].water, 500);
  const prod = await openApp(browser, { seed: V3 });
  await importInto(prod, file);
  assert.deepEqual(clean(await stored(prod.page)), clean(x));
  assert.deepEqual([...prod.errors, ...alpha.errors], []);
  await prod.close(); await alpha.close();
});

test("старый файл (формат 3) импортируется в alpha через миграцию; файл новее — отклоняется, данные не меняются", async () => {
  const alpha = await openApp(browser, { app: "alpha", seed: V4 });
  await importInto(alpha, { name: "old.json", text: JSON.stringify(V3) });
  assert.deepEqual(clean(await stored(alpha.page)), V4);
  await importInto(alpha, { name: "new.json", text: JSON.stringify({ ...V4, schemaVersion: 99 }) });
  assert.ok(alpha.dialogs.some(d => /новішою версією/.test(d)));
  assert.deepEqual(clean(await stored(alpha.page)), V4);
  await alpha.close();
});
