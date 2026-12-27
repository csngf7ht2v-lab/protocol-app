// PROTOCOL α 2.0.0-alpha.3: every screen in both themes at 320, 375, 390, 393, 402 and 430 px. Checked on each one: no
// horizontal scroll, nothing sticks out of the screen, tap areas of at least 44×44 px, input text of at least 16 px (Safari
// does not zoom), nothing with the look of a bare browser button, no arrows/marks as text icons. Synthetic data only.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { launch, openApp } from "./helpers/app.mjs";
import { richSeed, SCREENS } from "./helpers/alpha-seed.mjs";

const TODAY = new Date().toISOString().slice(0, 10);
let browser;
before(async () => { browser = await launch(); });
after(async () => { await browser.close(); });

// Runs in the page.
export function audit() {
  const out = [], W = document.documentElement.clientWidth, name = e => e.tagName.toLowerCase() + "." + String(e.className?.baseVal ?? e.className).split(" ")[0] + " «" + (e.getAttribute("aria-label") || e.textContent || "").trim().slice(0, 30) + "»";
  if (document.documentElement.scrollWidth > W) out.push("горизонтальная прокрутка " + document.documentElement.scrollWidth);
  const shown = e => { if (e.closest("[inert],[hidden]") || !e.checkVisibility({ checkOpacity: false, checkVisibilityCSS: true })) return false; const d = e.closest("details:not([open])"); return !d || !!e.closest("summary"); };
  const scroller = e => { for (let p = e.parentElement; p; p = p.parentElement) if (/(auto|scroll)/.test(getComputedStyle(p).overflowX) && p.scrollWidth > p.clientWidth) return true; return false; };
  for (const e of document.querySelectorAll("#view *, #sh21 *, header *")) {
    if (!shown(e) || e.closest("svg") || e.closest(".selSeg21,.sr20")) continue;
    const r = e.getBoundingClientRect(); if (!r.width || !r.height) continue;
    if ((r.left < -0.5 || r.right > W + 0.5) && !scroller(e)) out.push("за краем экрана: " + name(e) + " " + Math.round(r.left) + "–" + Math.round(r.right));
    // text wider than its box
    if (/^(BUTTON|B|SPAN|SMALL|P|H2|H3|LABEL|TD|TH|SUMMARY)$/.test(e.tagName) && e.clientWidth && e.scrollWidth > e.clientWidth + 1 && !e.querySelector(".sr20,.selSeg21,input[type=file]") && getComputedStyle(e).display !== "inline") out.push("текст не помещается: " + name(e) + " " + e.scrollWidth + ">" + e.clientWidth);
  }
  for (const e of document.querySelectorAll("#view button, #view summary, #view input:not([type=file]), #view select, #view textarea, #view a, #sh21 .wd21 label, #sh21 button, #sh21 input, header button")) {
    if (!shown(e) || e.matches(".selSeg21,.sr20,.sr20 *,[type=hidden]")) continue;
    const r = e.getBoundingClientRect(), cs = getComputedStyle(e);
    if (r.width < 43.5 || r.height < 43.5) if (!(e.matches("input[type=time],input[type=date]"))) out.push("мала область нажатия: " + name(e) + " " + r.width.toFixed(1) + "×" + r.height.toFixed(1));
    if (e.matches("input:not([type=checkbox]),select,textarea") && parseFloat(cs.fontSize) < 16) out.push("мелкий текст поля: " + name(e) + " " + cs.fontSize);
    if (e.tagName === "BUTTON" && (cs.borderStyle.includes("outset") || cs.fontFamily !== getComputedStyle(document.body).fontFamily)) out.push("кнопка без стиля: " + name(e));
    if (e.matches("button,summary") && /^[\s]*[←→‹›×✕✓✎★☆🗑⋯+−]+[\s]*$/u.test(e.textContent) && !e.querySelector("svg")) out.push("текстовый значок: " + name(e));
  }
  return [...new Set(out)];
}

for (const width of [320, 375, 390, 393, 402, 430]) test(`все экраны, ширина ${width}: без горизонтальной прокрутки и обрезанного текста, нажатия от 44 px, обе темы`, async () => {
  const bad = [];
  const jobs = ["dark", "light"].map(async theme => {
    const a = await openApp(browser, { app: "alpha", seed: richSeed(TODAY), viewport: { width, height: width < 375 ? 568 : 844 }, reducedMotion: "reduce", extraStorage: { "alpha20:protocol-ui-theme": theme } });
    assert.equal(await a.page.evaluate(() => document.documentElement.dataset.theme || "dark"), theme);
    for (const [name, open] of Object.entries(SCREENS)) {
      await a.page.evaluate(() => { closeSheet21(); ingredients = []; recipeActive18 = null; recipeIngredient18 = null; editingFood = null; });
      await a.page.evaluate(open);
      await a.page.waitForTimeout(30);
      const r = await a.page.evaluate(audit);
      bad.push(...r.map(x => `${theme} · ${name}: ${x}`));
    }
    assert.deepEqual(a.errors, []);
    await a.close();
  });
  await Promise.all(jobs);
  assert.deepEqual(bad, []);
});

test("пустая alpha: каждый экран открывается, вместо данных — подсказки, а не пустые блоки", async () => {
  const a = await openApp(browser, { app: "alpha", viewport: { width: 375, height: 812 }, reducedMotion: "reduce" });
  await a.page.evaluate(() => skip1615());
  for (const [name, open] of Object.entries(SCREENS)) {
    if (/Редагування|відкрито|Форма|Інгредієнт/.test(name)) continue;
    await a.page.evaluate(open); await a.page.waitForTimeout(20);
    assert.ok((await a.page.textContent("#view")).trim().length > 40, name);
    assert.deepEqual(await a.page.evaluate(audit), [], name);
  }
  await a.page.evaluate(() => { setTab(3); openCabinet163("progress"); });
  const t = await a.page.textContent("#view");
  assert.doesNotMatch(t, /NaN|undefined|null|Infinity/);
  assert.equal(await a.page.locator(".ch21 svg").count(), 0, "без записей графиков нет");
  await a.page.evaluate(() => { setTab(7); });
  assert.match(await a.page.textContent("#pNone21"), /Тут будуть твої продукти/);
  await a.page.evaluate(() => { setTab(2); });
  assert.match(await a.page.textContent("#view"), /Додай першу добавку/);
  assert.deepEqual(a.errors, []);
  await a.close();
});

test("старого оформления и системных окон нет: код экранов не вызывает confirm и prompt", async () => {
  const a = await openApp(browser, { app: "alpha", seed: richSeed(TODAY) });
  const native = []; a.page.on("dialog", d => native.push(d.message()));
  await a.page.evaluate(() => { setTab(7); });
  await a.page.click(".pcHead21 >> nth=1");
  await a.page.click('.pc21.open20 button:has-text("Видалити")');
  await a.page.waitForTimeout(600);
  assert.ok(a.dialogs.some(d => /^confirm: Видалити «Хліб цільнозерновий»/.test(d)), "вопрос в окне приложения");
  await a.page.evaluate(() => alert("Коротке повідомлення"));
  assert.equal(await a.page.locator(".toast20").last().innerText(), "Коротке повідомлення");
  assert.deepEqual(native, []);
  assert.deepEqual(a.errors, []);
  await a.close();
});

test("окно вопроса: Escape и «Скасувати» — отказ, фокус внутри окна и возвращается обратно", async () => {
  const a = await openApp(browser, { app: "alpha", seed: richSeed(TODAY), robot: false });
  await a.page.evaluate(() => setTab(7));
  await a.page.click(".pcHead21 >> nth=1");
  const del = '.pc21.open20 button:has-text("Видалити")';
  await a.page.click(del);
  assert.equal(await a.page.getAttribute(".dlgWrap21", "role"), "alertdialog");
  assert.equal(await a.page.evaluate(() => !!document.activeElement.closest(".dlgWrap21")), true);
  for (let i = 0; i < 4; i++) { await a.page.keyboard.press("Tab"); assert.equal(await a.page.evaluate(() => !!document.activeElement.closest(".dlgWrap21")), true, "Tab не выходит из окна"); }
  await a.page.keyboard.press("Escape");
  await a.page.waitForSelector(".dlgWrap21", { state: "detached" });
  assert.match(await a.page.evaluate(() => document.activeElement.textContent), /Видалити/);
  await a.page.click(del); await a.page.click(".dlgWrap21 [data-no]");
  await a.page.waitForSelector(".dlgWrap21", { state: "detached" });
  assert.equal(await a.page.evaluate(() => state.foods.length), 3, "отказ ничего не удаляет");
  await a.close();
});

test("переходы: прокрутка раздела запоминается, «Назад» возвращает к способам; reduced motion — без анимаций", async () => {
  const a = await openApp(browser, { app: "alpha", seed: richSeed(TODAY), reducedMotion: "reduce" });
  await a.page.evaluate(() => { setTab(3); openCabinet163("progress"); });
  assert.match(await a.page.textContent(".back21"), /Особистий кабінет/);
  assert.equal(await a.page.evaluate(() => document.getAnimations().filter(x => x.playState === "running" && x.effect.getTiming().duration > 20).length), 0, "без анимаций");
  await a.page.click(".back21");
  assert.equal(await a.page.isVisible(".cabTop21"), true);
  await a.page.evaluate(() => { setTab(6); chooseCalc19("manual"); });
  await a.page.click(".back21");
  assert.equal(await a.page.evaluate(() => calcMode19), "menu");
  assert.deepEqual(a.errors, []);
  await a.close();
});

test("300 сохранённых продуктов: список и поиск быстрые, поиск находит нужный", async () => {
  const a = await openApp(browser, { app: "alpha", seed: richSeed(TODAY, { many: true }), viewport: { width: 375, height: 812 } });
  const ms = await a.page.evaluate(() => { const t = performance.now(); setTab(7); return performance.now() - t; });
  assert.ok(ms < 1500, "открытие списка: " + Math.round(ms) + " мс");
  await a.page.fill("#q21", "продукт 277");
  assert.deepEqual(await a.page.evaluate(() => [...document.querySelectorAll(".pc21")].filter(x => !x.hidden).map(x => x.querySelector("b").textContent)), ["Продукт 277"]);
  await a.page.fill("#q21", "такого немає");
  assert.match(await a.page.textContent("#pNone21"), /Нічого не знайдено/);
  assert.deepEqual(a.errors, []);
  await a.close();
});

test("время и дата как в Safari (минимальная высота не действует): точная высота, строка ровно посередине, без системного вида", async () => {
  for (const width of [320, 393]) {
    const a = await openApp(browser, { app: "alpha", seed: richSeed(TODAY), viewport: { width, height: 852 }, reducedMotion: "reduce" });
    await a.page.addStyleTag({ content: "input[type=time],input[type=date]{min-height:0!important}" });
    const box = sel => a.page.evaluate(q => { const e = document.querySelector(q), c = getComputedStyle(e), n = x => parseFloat(c[x]); return { look: c.appearance, h: e.getBoundingClientRect().height, line: n("lineHeight"), top: n("paddingTop") + n("borderTopWidth"), bottom: n("paddingBottom") + n("borderBottomWidth") }; }, sel);
    const check = (b, name) => { assert.equal(b.look, "none", name); assert.equal(b.top, b.bottom, name); assert.equal(b.h, b.line + b.top + b.bottom, name + ": в поле ровно одна строка и равные отступы"); assert.ok(b.h >= 48, name + " " + b.h); };
    await a.page.evaluate(() => { setTab(2); openSupp21(); });
    check(await box("#supp [name=time]"), "время приёма");
    await a.page.click('#tq21 button:has-text("18:00")');
    assert.equal(await a.page.inputValue("#supp [name=time]"), "18:00");
    await a.page.evaluate(() => { closeSheet21(); setTab(3); openCabinet163("profile"); });
    check(await box("#profile1615 [type=date]"), "дата рождения");
    assert.deepEqual(a.errors, []);
    await a.close();
  }
});
