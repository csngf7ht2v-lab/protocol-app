// Layout of the profile forms and the dialogs (1.16.16), at screen widths 390, 375 and 320.
// Safari gives date fields their own minimum width and Chromium does not; to check the fix against it,
// every check also runs with that Safari behaviour imitated (SAFARI below). Synthetic data only.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { launch, openApp } from "./helpers/app.mjs";
import { V3 } from "./helpers/fixtures.mjs";

const WIDTHS = [390, 375, 320];
const SAFARI = "input[type=date][name=birthDate]{min-width:360px}"; // only the profile date field
let browser;
before(async () => { browser = await launch(); });
after(async () => { await browser.close(); });

async function open(width, safari, seed) {
  const a = await openApp(browser, seed ? { seed } : {});
  await a.page.setViewportSize({ width, height: 900 });
  if (safari) await a.page.addStyleTag({ content: SAFARI });
  return a;
}
// Every field and button of the form must lie inside its card (inside the border).
const outside = page => page.evaluate(() => {
  const form = document.getElementById("profile1615"), card = form.closest("section"), c = card.getBoundingClientRect();
  const st = getComputedStyle(card), left = c.left + parseFloat(st.borderLeftWidth), right = c.right - parseFloat(st.borderRightWidth);
  const out = [...form.querySelectorAll("input,select,button")].filter(el => el.offsetParent).map(el => {
    const r = el.getBoundingClientRect(); return { name: el.name || el.textContent.trim(), left: r.left - left, right: right - r.right };
  }).filter(x => x.left < -0.5 || x.right < -0.5);
  return { out, page: document.documentElement.scrollWidth - window.innerWidth };
});
// The date field has the height of the text fields next to it.
const heights = page => page.evaluate(() => {
  const f = document.getElementById("profile1615"), h = el => el.getBoundingClientRect().height;
  return { date: h(f.elements.birthDate), age: h(f.elements.age), height: h(f.elements.height) };
});
// Vertical gap between stacked buttons of a dialog.
const gaps = (page, sel) => page.evaluate(s => {
  const bs = [...document.querySelectorAll(s + " button")].map(b => b.getBoundingClientRect());
  return bs.slice(1).map((r, i) => r.top - bs[i].bottom);
}, sel);

for (const width of WIDTHS) for (const safari of [false, true]) {
  const name = `${width} px${safari ? ", как в Safari" : ""}`;

  test(`знакомство (${name}): все поля внутри карточки, дата той же высоты`, async () => {
    const a = await open(width, safari);
    assert.deepEqual(await outside(a.page), { out: [], page: 0 });
    const h = await heights(a.page);
    assert.ok(Math.abs(h.date - h.age) <= 2 && Math.abs(h.date - h.height) <= 2, JSON.stringify(h));
    await a.close();
  });

  test(`профиль в кабинете (${name}): все поля внутри карточки, и заполненные тоже`, async () => {
    const profile = { sex: "f", birthDate: "1995-03-10", age: null, ageDate: null, height: 168, weight: 64.5, target: 60, activity: 5, goal: "gain" };
    const a = await open(width, safari, { ...V3, profile });
    await a.page.evaluate(() => { setTab(3); openCabinet163("profile"); });
    assert.deepEqual(await outside(a.page), { out: [], page: 0 });
    await a.page.fill("#profile1615 [name=birthDate]", "");
    assert.deepEqual(await outside(a.page), { out: [], page: 0 }, "пустая дата");
    const h = await heights(a.page);
    assert.ok(Math.abs(h.date - h.age) <= 2, JSON.stringify(h));
    await a.close();
  });
}

for (const width of WIDTHS) {
  test(`окна (${width} px): между кнопками «Нові норми» и «Дані відрізняються» одинаковый промежуток 10 px`, async () => {
    const a = await open(width, false);
    const f = a.page.locator("#profile1615");
    await f.locator("[name=sex]").selectOption("m"); await f.locator("[name=age]").fill("30"); await f.locator("[name=height]").fill("180"); await f.locator("[name=weight]").fill("80");
    await f.locator("[name=activity]").selectOption("3"); await f.locator("[name=goal]").selectOption("maintain");
    await f.locator("button.primary").click();
    await a.page.waitForSelector("#norms1615");
    assert.deepEqual(await gaps(a.page, "#norms1615"), [10]);
    await a.page.click("#norms1615 [data-pick=keep]");
    await a.page.evaluate(() => { cloudAsk1612(); });
    await a.page.waitForSelector("#cloudAsk1612");
    assert.deepEqual(await gaps(a.page, "#cloudAsk1612"), [10]);
    const inside = await a.page.evaluate(() => [...document.querySelectorAll("[role=dialog] section")].every(s => [...s.querySelectorAll("button")].every(b => {
      const r = b.getBoundingClientRect(), c = s.getBoundingClientRect(); return r.left >= c.left && r.right <= c.right;
    })));
    assert.equal(inside, true, "кнопки внутри окна");
    assert.deepEqual(a.errors, []);
    await a.close();
  });
}

test("дата той же высоты, что соседние поля, и при другом шрифте (как на другом компьютере или iPhone)", async () => {
  for (const font of ["serif", "monospace", "sans-serif"]) for (const size of [14, 16, 19]) {
    const a = await open(390, true);
    await a.page.addStyleTag({ content: `#profile1615 input{font-family:${font}!important;font-size:${size}px!important}` });
    const h = await heights(a.page);
    assert.ok(Math.abs(h.date - h.age) <= 1 && Math.abs(h.date - h.height) <= 1, `${font} ${size}px: ${JSON.stringify(h)}`);
    assert.deepEqual(await outside(a.page), { out: [], page: 0 });
    await a.close();
  }
});
