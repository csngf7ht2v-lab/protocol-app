// PROTOCOL α 2.0.0-alpha.3: photo, label, barcode and voice screens show the real state of the work. The AI server, Open Food Facts,
// the camera and the microphone are fake: no paid requests. Synthetic data only.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { openApp, stored } from "./helpers/app.mjs";
import { richSeed } from "./helpers/alpha-seed.mjs";

const TODAY = new Date().toISOString().slice(0, 10);
const PNG = { name: "f.png", mimeType: "image/png", buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAIAAAACUFjqAAAAEklEQVR4nGP4z8CABzGMSjNgCRYAt8pjnQuW8k0AAAAASUVORK5CYII=", "base64") };
const DISH = { name: "Курка з рисом", percent: 100, note: "Орієнтовно.", items: [{ name: "Куряче філе", grams: 160, k: 150, p: 29, f: 3, c: 0 }, { name: "Рис", grams: 200, k: 130, p: 2.7, f: 0.3, c: 28 }] };
let browser;
before(async () => { browser = await chromium.launch({ args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"] }); });
after(async () => { await browser.close(); });
// answers: path start → { json, status }; held until release() so that the waiting state can be checked.
function server(answers) {
  let go; const gate = new Promise(r => go = r), seen = [];
  return { seen, release: () => go(), push: async (m, p) => { if (m === "GET") return { json: { menuSearch: true } }; seen.push(p); await gate; const k = Object.keys(answers).find(x => p.startsWith(x)); return answers[k] || { status: 500, json: {} }; } };
}
const open = (o = {}) => openApp(browser, { app: "alpha", seed: richSeed(TODAY, { days: 3 }), extraStorage: { "alpha20:protocol-push-settings": '{"token":"synthetic","enabled":false}' }, ...o });

test("фото блюда: превью → линия и этапы только пока идёт запрос → склад правится → запись в дневнике", async () => {
  const s = server({ "/analyze-dish": { json: { dish: DISH } } }), a = await open({ push: s.push }), p = a.page;
  await p.evaluate(() => { setTab(6); chooseCalc19("plate"); });
  await p.setInputFiles("#main15", PNG); await p.waitForSelector("#pic15:not([hidden])");
  assert.equal(await p.isVisible("#an15"), false, "до запроса этапов нет");
  await p.click("#analyze15");
  await p.waitForSelector("#an15 li.now21");
  assert.match(await p.textContent("#an15 li.now21"), /ШІ оцінює страву/);
  assert.match(await p.textContent("#an15 .sec21"), /^\d+ с$/, "настоящие секунды");
  assert.doesNotMatch(await p.textContent("#an15"), /%/, "никаких выдуманных процентов");
  assert.equal(await p.isVisible("#result15"), false);
  s.release(); await p.waitForSelector("#result15:not([hidden])");
  assert.equal(await p.isVisible("#an15"), false);
  assert.equal(await p.textContent("#plateRes21 [data-r=k]"), "500");
  await p.fill("#rows15 .item >> nth=0 >> .step21 input", "100");
  await p.waitForFunction(() => document.querySelector("#plateRes21 [data-r=k]").textContent === "410");
  await p.click("#save15"); await p.waitForFunction(() => tab === 0);
  const x = (await stored(p)).days[TODAY].food.at(-1);
  assert.deepEqual([x.name, x.k, x.source.type, x.source.was.type], ["Курка з рисом", 410, "manual", "ai"]);
  assert.equal(s.seen.length, 1); assert.deepEqual(a.errors, []);
  await a.close();
});

test("фото блюда: ошибка сервера — этапы исчезают, понятный текст, можно повторить", async () => {
  const s = server({ "/analyze-dish": { status: 429, json: { error: "SCAN_LIMIT" } } }), a = await open({ push: s.push }), p = a.page;
  await p.evaluate(() => { setTab(6); chooseCalc19("plate"); });
  await p.fill("#text15", "Борщ"); await p.click("#analyze15"); s.release();
  await p.waitForFunction(() => /Ліміт/.test(document.getElementById("status15").textContent) && !document.getElementById("status15").hidden);
  assert.equal(await p.isVisible("#an15"), false);
  assert.equal(await p.isEnabled("#analyze15"), true);
  assert.equal(await p.inputValue("#text15"), "Борщ", "текст не потерян");
  assert.deepEqual(a.errors, []);
  await a.close();
});

test("этикетка: этапы → форма с ценностями → «Ти перевірив усі значення?» → источник «етикетка»", async () => {
  const s = server({ "/analyze-label": { json: { label: { name: "Йогурт", basis: "100g", k: 97, p: 9, f: 5, c: 4, packageGrams: 200 } } } }), a = await open({ push: s.push }), p = a.page;
  await p.evaluate(() => { setTab(6); chooseCalc19("photo"); });
  await p.setInputFiles("#labelPhoto", PNG);
  await p.waitForFunction(() => /читає/.test(document.querySelector("#an19 li.now21")?.textContent || ""));
  s.release(); await p.waitForFunction(() => document.querySelector("#food [name=k]").value === "97");
  assert.equal(await p.isVisible("#an19"), false);
  await p.fill("#food [name=grams]", "200"); await p.click("#food button.primary");
  await p.waitForFunction(() => day().food.some(x => x.name === "Йогурт" && x.k === 194));
  const x = (await stored(p)).days[TODAY].food.at(-1);
  assert.deepEqual([x.source.type, x.source.confirmed], ["label", true]);
  assert.ok(a.dialogs.some(d => /Ти перевірив усі значення/.test(d)));
  assert.deepEqual(a.errors, []);
  await a.close();
});

const detector = codes => `window.BarcodeDetector=class{static async getSupportedFormats(){return ['ean_13']}constructor(){}async detect(){return window.__code?[{rawValue:window.__code}]:[]}};`;
test("штрихкод: рамка → линия, пока камера ищет → «знайдено» → карточка продукта; остановка возвращает рамку", async () => {
  const a = await open(), p = a.page;
  await p.evaluate(detector());
  await a.ctx.route("https://world.openfoodfacts.org/**", r => r.fulfill({ status: 200, contentType: "application/json", headers: { "Access-Control-Allow-Origin": "*" }, body: JSON.stringify({ status: 1, product: { code: "4820000000017", product_name_uk: "Кефір 2,5%", nutriments: { "energy-kcal_100g": 53, proteins_100g: 2.8, fat_100g: 2.5, carbohydrates_100g: 4 } } }) }));
  await p.evaluate(() => { setTab(6); chooseCalc19("barcode"); });
  const st = () => p.getAttribute("#cam21", "data-st");
  assert.equal(await st(), "idle");
  await p.click("#barcodeCamera"); await p.waitForSelector('#cam21[data-st="scan"]');
  await p.click("#barcodeStop"); assert.equal(await st(), "idle");
  await p.click("#barcodeCamera"); await p.waitForSelector('#cam21[data-st="scan"]');
  await p.evaluate(() => { window.__code = "4820000000017"; });
  await p.waitForSelector('#cam21[data-st="found"]');
  await p.waitForSelector("#found21:not([hidden])");
  assert.match(await p.textContent("#found21"), /Кефір 2,5%.*53 ккал/s);
  await p.fill("#food [name=grams]", "200"); await p.click("#food button.primary");
  await p.waitForFunction(() => day().food.some(x => x.name === "Кефір 2,5%"));
  const x = (await stored(p)).days[TODAY].food.at(-1);
  assert.deepEqual([x.k, x.source.type, x.source.ref], [106, "base", "off"]);
  assert.deepEqual(a.errors, []);
  await a.close();
});

test("голос: запись с временем и волной по настоящему звуку → готово → расшифровка → текст; ещё раз и отмена", async () => {
  const s = server({ "/transcribe": { json: { text: "Борщ зі сметаною" } } }), a = await open({ push: s.push }), p = a.page, v = "#mainVoice161", st = x => p.waitForSelector(`${v}[data-st=${x}]`);
  await p.evaluate(() => { setTab(6); chooseCalc19("plate"); document.getElementById("mode161").value = "audio"; });
  await p.fill("#text15", "Обід:");
  await p.click("[data-mic16=text15]"); await st("rec");
  await p.waitForFunction(() => /0:0[1-9] \/ 0:30/.test(document.querySelector(".vTime21").textContent));
  const bars = () => p.evaluate(() => [...document.querySelectorAll(".vSlot21 .wave20 i, .vSlot21 .wave20 rect, .vSlot21 .wave20 span")].map(x => x.getAttribute("style") || x.getAttribute("height")).join());
  const seen = new Set(); for (let i = 0; i < 12; i++) { seen.add(await bars()); await p.waitForTimeout(90); }
  assert.ok(seen.size > 1, "волна меняется вместе со звуком");
  await p.click(".vRec21"); await st("ready");
  assert.equal(s.seen.length, 0, "без согласия запись никуда не отправляется");
  await p.click(`${v} .vAgain21`); await st("rec"); await p.waitForTimeout(300); await p.click(".vRec21"); await st("ready");
  await p.click(`${v} [data-transcribe]`); await st("send"); s.release(); await st("done");
  assert.match(await p.textContent(".vText21"), /Борщ зі сметаною/);
  await p.click(".vOk21");
  assert.equal(await p.isVisible(v), false);
  assert.match(await p.inputValue("#text15"), /^Обід:.*Борщ зі сметаною/s);
  await p.click("[data-mic16=text15]"); await st("rec"); await p.click(`${v} [data-cancel]`);
  await p.waitForSelector(v, { state: "hidden" });
  assert.match(await p.inputValue("#text15"), /Борщ зі сметаною/, "отмена не портит текст");
  assert.equal(s.seen.length, 1);
  assert.deepEqual(a.errors, []);
  await a.close();
});
