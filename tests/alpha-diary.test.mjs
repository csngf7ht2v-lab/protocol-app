// PROTOCOL α (2.0.0-alpha.3): «Щоденник» (instead of «Головна» and «Харчування»), the 7-day strip, «ДЕННА ЕНЕРГІЯ»,
// meal cards, the bottom bar, the add-food sheet and the menu. Numbers must be those of the existing functions,
// every action must reach the existing handler. AI is never called (no network in tests). Synthetic data only.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { launch, openApp, stored } from "./helpers/app.mjs";

let browser;
before(async () => { browser = await launch(); });
after(async () => { await browser.close(); });

const TODAY = () => new Date().toISOString().slice(0, 10);
const shiftIso = (iso, n) => { const d = new Date(iso + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const SRC = { type: "manual", confirmed: false, edited: false };
const e = (name, meal, k, p, f, c, grams) => ({ name, meal, k, p, f, c, grams, unit: "g", mode: "100", per100: { k: k * 100 / grams, p: p * 100 / grams, f: f * 100 / grams, c: c * 100 / grams }, source: SRC });
function seed({ goal = 2300, food } = {}) {
  const t = TODAY(), days = {};
  days[shiftIso(t, -1)] = { food: [e("Гречка", "Обід", 330, 12, 3, 64, 100)], water: 0, done: [], weight: null };
  days[t] = { food: food || [e("Пластівці", "Сніданок", 310, 10, 7, 50, 250), e("Сир", "Сніданок", 160, 15, 10, 4, 110),
    e("Індичка", "Обід", 520.04, 50, 9, 52, 350), e("Йогурт", "Перекус", 226, 32, 9, 6, 300)], water: 750, done: [], weight: null };
  const g = { k: goal, p: 200, f: 65, c: 229, w: 2500, target: 76 };
  return { schemaVersion: 4, goals: g, goalHistory: [{ from: shiftIso(t, -30), ...g, source: "manual" }], profile: null, days,
    supp: [{ id: "s1", name: "Омега-3", dose: "1 капсула", time: "09:00", repeat: "daily" }], foods: [], favorites: [] };
}
const open = (opts = {}) => openApp(browser, { app: "alpha", seed: seed(opts), reducedMotion: "reduce", ...opts.open });
const view = a => a.page.textContent("#view");
const noOverflow = async (a, what) => assert.ok(await a.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "нет горизонтальной прокрутки: " + what);

test("«Щоденник» — стартовый экран: цифры те же, что считает приложение; «Харчування» убрано из меню", async () => {
  const a = await open();
  const want = await a.page.evaluate(() => { const t = totals(), g = goalsOn1615(date); return { k: fmt(t.k), p: fmt(t.p), f: fmt(t.f), c: fmt(t.c), gk: g.k, pct: Math.round(t.k / g.k * 100), left: fmt(g.k - t.k) }; });
  assert.equal(want.k, 1216);
  const text = (await view(a)).replace(/\u202F/g, "");
  assert.match(text, /Щоденник/);
  assert.equal((await a.page.textContent(".kcal20")).replace(/\u202F/g, ""), String(want.k));
  assert.match(text, new RegExp("із " + want.gk + " ккал"));
  assert.match(text, new RegExp(want.pct + "% норми"));
  assert.match(text, new RegExp("Залишилось " + want.left + " ккал"));
  for (const [cls, v, g] of [["mP20", want.p, 200], ["mF20", want.f, 65], ["mC20", want.c, 229]]) {
    assert.equal((await a.page.textContent("." + cls + " .val20")).replace(/\u202F/g, ""), v + "/ " + g + " г");
    const w = await a.page.$eval("." + cls + " .bar20 i", el => parseFloat(el.style.width));
    assert.ok(Math.abs(w - Math.min(100, v / g * 100)) < 0.01, cls + " полоса");
  }
  // the balance features of 1.16.17, water, supplements, «Підсумок дня» and «Повторити прийом їжі» are on the same screen
  for (const s of ["Що це?", "Підсумок дня", "Повторити прийом їжі", "Водний баланс", "Добавки", "Омега-3", "Прийоми їжі"]) assert.ok(text.includes(s), s);
  // the menu: no «Харчування» and no «Головна»; tab 1 opens the diary
  const nav = await a.page.textContent("#nav");
  assert.doesNotMatch(nav, /Харчування|Головна/);
  for (const s of ["Щоденник", "Калькулятор КБЖВ", "Рецепти", "Мої продукти та страви", "Прогрес", "Добавки", "Особистий кабінет", "Налаштування"]) assert.ok(nav.includes(s), s);
  await a.page.evaluate(() => setTab(1));
  assert.equal(await a.page.evaluate(() => tab), 0);
  assert.equal(await a.page.isVisible("#dayBar163"), false, "старая строка даты не дублирует ленту дней");
  assert.deepEqual(a.errors, []);
  await a.close();
});

test("лента 7 дней: с понедельника, активный день, точки у заполненных дней, клик, стрелки, свайп, календарь, «Сьогодні»", async () => {
  const a = await open();
  const days = await a.page.$$eval(".d20", els => els.map(x => ({ d: x.dataset.date, on: x.getAttribute("aria-pressed"), dot: !!x.querySelector("i.on20"), wd: x.querySelector("span").textContent })));
  assert.equal(days.length, 7);
  assert.equal(days[0].wd, "Пн");
  assert.equal(days.find(x => x.on === "true").d, TODAY());
  assert.equal(days.find(x => x.d === TODAY()).dot, true);
  const y = shiftIso(TODAY(), -1);
  if (days.some(x => x.d === y)) assert.equal(days.find(x => x.d === y).dot, true, "вчера есть запись");
  for (const x of days) if (x.d > TODAY()) assert.equal(x.dot, false);
  // click a day
  const other = days.find(x => x.d !== TODAY()).d;
  await a.page.click(`.d20[data-date="${other}"]`);
  assert.equal(await a.page.evaluate(() => date), other);
  assert.equal(await a.page.getAttribute(`.d20[data-date="${other}"]`, "aria-pressed"), "true");
  // keyboard
  await a.page.focus(".d20[aria-pressed=true]");
  await a.page.keyboard.press("ArrowRight");
  assert.equal(await a.page.evaluate(() => date), shiftIso(other, 1));
  // swipe left = next week, right = previous week
  const swipe = dx => a.page.evaluate(dx => {
    const w = document.getElementById("week20"), t = (x) => new Touch({ identifier: 1, target: w, clientX: x, clientY: 100 });
    w.dispatchEvent(new TouchEvent("touchstart", { touches: [t(200)], changedTouches: [t(200)] }));
    w.dispatchEvent(new TouchEvent("touchend", { touches: [], changedTouches: [t(200 + dx)] }));
  }, dx);
  const before = await a.page.evaluate(() => date);
  await swipe(-120);
  assert.equal(await a.page.evaluate(() => date), shiftIso(before, 7));
  assert.match(await a.page.getAttribute("#week20", "class"), /wkNext20/);
  await swipe(120);
  assert.equal(await a.page.evaluate(() => date), before);
  await swipe(-20);
  assert.equal(await a.page.evaluate(() => date), before, "короткое движение — не свайп");
  // the calendar (date field over the date line) and «Сьогодні»
  await a.page.fill("#cal20", "2026-03-02");
  await a.page.dispatchEvent("#cal20", "change");
  assert.equal(await a.page.evaluate(() => date), "2026-03-02");
  assert.match(await view(a), /Понеділок, 2 березня 2026/);
  await a.page.click(".today20");
  assert.equal(await a.page.evaluate(() => date), TODAY());
  assert.deepEqual(a.errors, []);
  await a.close();
});

test("превышение цели — янтарный цвет и «+N ккал»; без цели — «Ціль не задано» без NaN; пустой день", async () => {
  const over = await open({ food: [e("Піца", "Обід", 2500, 100, 100, 250, 600)] });
  assert.match(await over.page.getAttribute(".energy20", "class"), /over20/);
  assert.match((await view(over)).replace(/\u202F/g, ""), /Перевищення цілі · \+200 ккал/);
  assert.match(await over.page.getAttribute(".pct20", "class"), /s1617-over/);
  assert.equal(await over.page.$eval(".arc20", el => Math.round(parseFloat(el.style.strokeDashoffset))), 0, "кольцо заполнено");
  await over.close();
  const none = await open({ goal: 0 });
  const t = await view(none);
  assert.match(t, /Ціль не задано/);
  assert.doesNotMatch(t, /NaN|Infinity|undefined/);
  await none.close();
  const empty = await open({ food: [] });
  assert.match(await view(empty), /Записів ще немає/);
  assert.equal(await empty.page.textContent(".kcal20"), "0");
  await empty.close();
});

test("карточки приёмов пищи: 4 карточки, раскрытие, «Розгорнути всі / Згорнути всі», закрытые недоступны с клавиатуры", async () => {
  const a = await open();
  const cards = await a.page.$$eval(".meal20", els => els.map(x => [x.dataset.meal, x.querySelector(".mt20 strong").textContent, x.querySelector(".mk20 b").textContent, x.querySelector(".mt20 small").textContent]));
  assert.deepEqual(cards.map(x => x[1]), ["Сніданок", "Обід", "Вечеря", "Перекуси"]);
  assert.deepEqual(cards.map(x => x[2]), ["470", "520", "0", "226"]);
  assert.equal(cards[0][3], "Б 25 · Ж 17 · В 54");
  assert.equal(cards[2][3], "Ще немає записів");
  assert.equal(await a.page.getAttribute("#list167-0", "inert"), "");
  await a.page.click(".meal20 >> nth=0 >> .mealHead20");
  assert.equal(await a.page.getAttribute(".meal20 >> nth=0 >> .mealHead20", "aria-expanded"), "true");
  assert.equal(await a.page.getAttribute("#list167-0", "inert"), null);
  assert.match(await a.page.textContent("#list167-0"), /Пластівці.*310 ккал.*250 г · Б 10 · Ж 7 · В 50/);
  await a.page.click("#all20");
  assert.equal(await a.page.$$eval(".meal20.open20", x => x.length), 4);
  assert.equal(await a.page.textContent("#all20"), "Згорнути всі");
  await a.page.click("#all20");
  assert.equal(await a.page.$$eval(".meal20.open20", x => x.length), 0);
  assert.equal(await a.page.textContent("#all20"), "Розгорнути всі");
  // the open state survives a re-render of the same day
  await a.page.click(".meal20 >> nth=1 >> .mealHead20");
  await a.page.evaluate(() => water(250));
  assert.equal(await a.page.$$eval(".meal20.open20", x => x.map(c => c.dataset.meal)).then(x => x.join()), "Обід");
  await a.close();
});

test("окно «Додати їжу»: выбор приёма пищи и все способы ведут в настоящие обработчики", async () => {
  const a = await open();
  await a.page.click(".addMain20");
  assert.equal(await a.page.isVisible(".sheet20"), true);
  assert.equal(await a.page.evaluate(() => document.getElementById("dock20").hidden), true, "нижняя панель спрятана под окном");
  const ways = await a.page.$$eval(".way20 b", x => x.map(y => y.textContent));
  assert.deepEqual(ways, ["Фото страви", "Голосове введення", "Штрихкод", "База продуктів", "Обране", "Фото етикетки", "Ручне введення", "Конструктор страв", "Рецепти", "Текстовий опис страви", "Нещодавні"]);
  assert.deepEqual(await a.page.$$eval(".chip20", x => x.map(y => y.textContent)), ["Сніданок", "Обід", "Вечеря", "Перекуси"]);
  await a.page.keyboard.press("Escape");
  await a.page.waitForTimeout(50);
  assert.equal(await a.page.evaluate(() => sheet20), false);

  const via = async (way, meal = "Вечеря") => {
    await a.page.evaluate(() => setTab(0));
    await a.page.click(".addMain20");
    await a.page.click(`.chip20:text-is("${meal === "Перекус" ? "Перекуси" : meal}")`);
    await a.page.click(`.way20[data-way="${way}"]`);
    return a.page.evaluate(() => ({ tab, mode: calcMode19, meal: document.querySelector("#food [name=meal]")?.value, meal15: document.getElementById("meal15")?.value, dish: document.querySelector("[name=dishMeal]")?.value, active: document.activeElement?.id }));
  };
  const manual = await via("manual");
  assert.deepEqual([manual.tab, manual.mode, manual.meal], [6, "manual", "Вечеря"]);
  assert.equal((await via("manual", "Перекус")).meal, "Перекус");
  assert.equal((await via("barcode")).mode, "barcode");
  assert.equal(await a.page.isVisible("#barcodeBlock19"), true);
  assert.equal((await via("saved")).mode, "saved");
  assert.equal((await via("label")).mode, "photo");
  assert.equal(await a.page.isVisible("#labelPhoto"), true);
  const dish = await via("dish", "Обід");
  assert.equal(dish.mode, "dish");
  assert.equal(dish.dish, "Обід");
  assert.equal((await via("recipes")).tab, 5);
  assert.equal((await via("fav")).tab, 7);
  assert.match(await view(a), /Обране/);
  const text = await via("text", "Сніданок");
  assert.deepEqual([text.mode, text.meal15, text.active], ["plate", "Сніданок", "text15"]);
  const chooser = a.page.waitForEvent("filechooser", { timeout: 3000 });
  const photo = await via("photoDish");
  assert.equal(photo.mode, "plate");
  assert.ok(await chooser, "сразу открывается выбор фото");
  const voice = await via("voice");
  assert.equal(voice.mode, "plate");
  assert.equal(await a.page.isVisible("#mainVoice161"), true, "голосовой ввод запущен существующей кнопкой микрофона");
  await a.page.evaluate(() => document.querySelector("#mainVoice161 [data-cancel]")?.click());
  await via("recent");
  assert.ok(await a.page.locator(".recent13 .li21").count() > 0, "«Нещодавні» — список сразу открыт");
  // an entry being edited keeps its own meal
  await a.page.evaluate(() => { setTab(0); pendingMeal20 = "Вечеря"; loadDiary13(0, true); });
  assert.equal(await a.page.inputValue("#food [name=meal]"), "Сніданок");
  assert.deepEqual(a.errors, []);
  await a.close();
});

test("добавление, правка, удаление с анимацией, объединение и разъединение — из карточек; данные сохраняются", async () => {
  const a = await openApp(browser, { app: "alpha", seed: seed() });
  // add through the sheet → manual form
  await a.page.click(".meal20 >> nth=2 >> .plus20");
  assert.equal(await a.page.getAttribute('.chip20[aria-checked=true]', "role"), "radio");
  assert.equal(await a.page.textContent(".chip20[aria-checked=true]"), "Вечеря", "«+» в карточке выбирает её приём пищи");
  await a.page.click('.way20[data-way="manual"]');
  await a.page.fill("#food [name=name]", "Риба");
  await a.page.fill("#food [name=grams]", "200");
  for (const [k, v] of [["k", "150"], ["p", "20"], ["f", "7"], ["c", "0"]]) await a.page.fill(`#food [name=${k}]`, v);
  await a.page.click("#food button.primary");
  let s = await stored(a.page);
  const fish = s.days[TODAY()].food.find(x => x.name === "Риба");
  assert.deepEqual([fish.meal, fish.k, fish.p, fish.grams], ["Вечеря", 300, 40, 200], "та же формула на 100 г × количество");
  await a.page.evaluate(() => setTab(0));
  await a.page.waitForTimeout(900);
  assert.equal(await a.page.textContent(".meal20 >> nth=2 >> .mk20 b"), "300");
  // edit from the card: pencil → the existing form; saving returns to the diary with the meal open
  await a.page.click(".meal20 >> nth=2 >> .mealHead20");
  await a.page.click('.meal20 >> nth=2 >> button[aria-label="Редагувати: Риба"]');
  assert.equal(await a.page.inputValue("#food [name=name]"), "Риба");
  await a.page.fill("#food [name=k]", "100");
  await a.page.click("#food button.primary");
  assert.equal(await a.page.evaluate(() => tab), 0);
  assert.match(await a.page.getAttribute(".meal20 >> nth=2", "class"), /open20/);
  await a.page.waitForTimeout(900);
  assert.equal(await a.page.textContent(".meal20 >> nth=2 >> .mk20 b"), "200");
  // delete: the row fades and collapses, then the entry is gone
  await a.page.click('button[aria-label="Видалити: Риба"]');
  assert.match(await a.page.getAttribute('.e20:has(button[aria-label="Видалити: Риба"])', "class"), /out20/);
  await a.page.waitForTimeout(400);
  s = await stored(a.page);
  assert.equal(s.days[TODAY()].food.some(x => x.name === "Риба"), false);
  // merge two breakfast entries into a dish, then split it
  await a.page.click(".meal20 >> nth=0 >> .mealHead20");
  await a.page.click(".meal20 >> nth=0 >> .merge168");
  await a.page.check(".choose168 input[value='0']");
  await a.page.check(".choose168 input[value='1']");
  await a.page.fill(".choose168 [name=title168]", "Сніданок-страва");
  await a.page.click(".choose168 [type=submit]");
  assert.match(await a.page.textContent("#list167-0"), /Сніданок-страва.*470 ккал.*Склад страви · 2/);
  s = await stored(a.page);
  assert.equal(s.days[TODAY()].food.filter(x => x.meal === "Сніданок").length, 1);
  await a.page.click("#list167-0 .parts168 summary");
  await a.page.click("#list167-0 .parts168 button");
  s = await stored(a.page);
  assert.deepEqual(s.days[TODAY()].food.filter(x => x.meal === "Сніданок").map(x => x.name).sort(), ["Пластівці", "Сир"]);
  // persistence
  await a.page.reload();
  await a.page.waitForFunction(() => document.getElementById("view")?.children.length > 0);
  await a.page.waitForTimeout(900);
  assert.equal(await a.page.textContent(".meal20 >> nth=0 >> .mk20 b"), "470");
  assert.deepEqual(a.errors, []);
  await a.close();
});

test("анимации: числа и кольцо идут от прежних значений; без изменений — не перезапускаются; с «уменьшить движение» — сразу", async () => {
  const a = await openApp(browser, { app: "alpha", seed: seed() });
  await a.page.waitForTimeout(900);
  assert.equal((await a.page.textContent(".kcal20")).replace(/\u202F/g, ""), "1216");
  await a.page.evaluate(() => render());
  assert.equal((await a.page.textContent(".kcal20")).replace(/\u202F/g, ""), "1216", "та же цифра — без повторной анимации");
  await a.page.evaluate(() => water(250));
  assert.equal((await a.page.textContent(".kcal20")).replace(/\u202F/g, ""), "1216");
  await a.page.evaluate(() => { const d = new Date(date + "T12:00:00"); d.setDate(d.getDate() - 1); changeDate(localDate(d)); });
  const mid = (await a.page.textContent(".kcal20")).replace(/\u202F/g, "");
  assert.notEqual(mid, "330", "переход к значению другого дня идёт плавно");
  await a.page.waitForTimeout(800);
  assert.equal((await a.page.textContent(".kcal20")).replace(/\u202F/g, ""), "330");
  await a.close();
  const r = await open();
  assert.equal((await r.page.textContent(".kcal20")).replace(/\u202F/g, ""), "1216", "с reduced motion значение сразу");
  assert.equal(await r.page.evaluate(() => getComputedStyle(document.querySelector(".arc20")).transitionDuration), "1e-05s");
  await r.close();
});

test("нижняя панель: только в «Щоденнику», прячется при меню, окне, клавиатуре и не закрывает последний блок", async () => {
  const a = await open();
  const hidden = () => a.page.evaluate(() => document.getElementById("dock20").hidden);
  assert.equal(await hidden(), false);
  await a.page.click("#menuToggle");
  assert.equal(await hidden(), true, "меню");
  await a.page.evaluate(() => menu17(false));
  assert.equal(await hidden(), false);
  await a.page.click(".rep20 .foldHead20"); // alpha.2: «Повторити прийом їжі» opens on tap
  await a.page.focus(".copy16 select, #view select");
  assert.equal(await hidden(), true, "поле ввода в фокусе");
  await a.page.evaluate(() => document.activeElement.blur());
  await a.page.waitForTimeout(100);
  assert.equal(await hidden(), false);
  await a.page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  const [last, dock] = await a.page.evaluate(() => [document.querySelector("#view > :last-child").getBoundingClientRect().bottom, document.getElementById("dock20").getBoundingClientRect().top]);
  assert.ok(last <= dock, "последний блок виден над панелью: " + last + " ≤ " + dock);
  await a.page.evaluate(() => setTab(6));
  assert.equal(await hidden(), true, "в калькуляторе панели нет");
  await a.close();
});

test("голосовой уровень и линия сканирования: волна от потока микрофона, линия — у фото во время ожидания", async () => {
  const a = await openApp(browser, { app: "alpha", seed: seed() });
  await a.page.evaluate(() => { setTab(6); chooseCalc19("plate"); });
  const bars = await a.page.evaluate(async () => {
    const ctx = new AudioContext(), dest = ctx.createMediaStreamDestination(), osc = ctx.createOscillator();
    osc.connect(dest); osc.start();
    const panel = document.getElementById("mainVoice161"); panel.hidden = false;
    wave20(dest.stream, panel);
    await new Promise(r => setTimeout(r, 200));
    const n = panel.querySelectorAll(".wave20 i").length;
    wave20(null);
    return [n, panel.querySelectorAll(".wave20").length];
  });
  assert.deepEqual(bars, [24, 0]);
  assert.equal(await a.page.evaluate(() => document.getElementById("pic15").parentNode.className), "shot20");
  assert.equal(await a.page.evaluate(() => getComputedStyle(document.querySelector(".shot20"), "::after").opacity), "0", "без ожидания линии нет");
  await a.page.evaluate(() => { const p = document.getElementById("pic15"); p.src = "data:image/gif;base64,R0lGODlhAQABAAAAACw="; p.hidden = false; document.getElementById("analyze15").disabled = true; });
  assert.equal(await a.page.evaluate(() => getComputedStyle(document.querySelector(".shot20"), "::after").opacity), "1", "во время запроса видна линия");
  assert.deepEqual(a.errors, []);
  await a.close();
});

for (const width of [320, 375, 390, 430]) {
  test(`ширина ${width}: нет горизонтальной прокрутки на «Щоденнику», в раскрытых карточках, окне добавления и меню; нет ошибок`, async () => {
    const a = await openApp(browser, { app: "alpha", seed: seed(), viewport: { width, height: 800 }, reducedMotion: "reduce" });
    await noOverflow(a, "Щоденник");
    await a.page.click("#all20");
    await noOverflow(a, "карточки");
    const fit = await a.page.$$eval(".e20, .mealTop20, .m20, .d20", els => els.every(x => { const r = x.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth; }));
    assert.ok(fit, "элементы в пределах экрана");
    await a.page.click(".addMain20");
    await noOverflow(a, "окно");
    assert.ok(await a.page.$$eval(".way20", els => els.every(x => x.getBoundingClientRect().right <= innerWidth)));
    await a.page.click("#sheet20 .x20");
    await a.page.click("#menuToggle");
    await noOverflow(a, "меню");
    assert.deepEqual(a.errors, []);
    await a.close();
  });
}
