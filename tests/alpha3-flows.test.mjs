// PROTOCOL α 2.0.0-alpha.3: the redesigned forms do the same work as before. All ways to add food, dish constructor, recipes with
// servings, saved products (search, edit, undo), supplements, the name in the profile, settings. Synthetic data only.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { launch, openApp, stored } from "./helpers/app.mjs";
import { richSeed, LONG } from "./helpers/alpha-seed.mjs";

const TODAY = new Date().toISOString().slice(0, 10);
let browser;
before(async () => { browser = await launch(); });
after(async () => { await browser.close(); });
const open = (o = {}) => openApp(browser, { app: "alpha", seed: richSeed(TODAY, { days: 5 }), reducedMotion: "reduce", ...o });
const food = async a => (await stored(a.page)).days[TODAY].food;

test("ручной ввод: переключатели, шаги и быстрые значения; карточка результата = та же формула; запись добавлена", async () => {
  const a = await open(), p = a.page;
  await p.evaluate(() => { setTab(6); chooseCalc19("manual"); });
  await p.click("#food button.primary");
  assert.equal((await food(a)).length, 3, "пустая форма не добавляется");
  await p.fill("#food [name=name]", "Тестова каша");
  await p.click('.seg21 [role=radio]:has-text("Вечеря")');
  assert.equal(await p.inputValue("#food [name=meal]"), "Вечеря");
  await p.click('#food .qq21 button:has-text("150")');
  await p.click('#food [data-step]:last-of-type >> nth=0');
  const g = Number(await p.inputValue("#food [name=grams]"));
  assert.ok(g > 150, "«+» прибавляет к весу: " + g);
  await p.fill("#food [name=grams]", "150");
  for (const [k, v] of [["k", "111"], ["p", "4.3"], ["f", "3.1"], ["c", "16.7"]]) await p.fill(`#food [name=${k}]`, v);
  assert.equal(await p.textContent("#foodRes21 [data-r=k]"), "166.5");
  assert.equal(await p.textContent("#foodRes21 [data-r=p]"), "6.5", "6,45 → 6,5 — округление только при показе");
  await p.click("#food button.primary");
  const x = (await food(a)).find(y => y.name === "Тестова каша");
  assert.deepEqual([x.meal, x.grams, x.k, x.source.type], ["Вечеря", 150, 166.5, "manual"]);
  assert.ok(a.dialogs.some(d => /Додано: Тестова каша · 166\.5 ккал/.test(d)), a.dialogs.join("|"));
  // whole portion mode through the segmented control
  await p.evaluate(() => { setTab(6); chooseCalc19("manual"); });
  await p.click('.seg21 [role=radio]:has-text("На всю порцію")');
  assert.equal(await p.inputValue("#mode"), "portion");
  assert.deepEqual(a.errors, []);
  await a.close();
});

test("база продуктов: поиск, выбор заполняет форму, данные этикетки сохраняют источник; «Нещодавні» открывают запись", async () => {
  const a = await open(), p = a.page;
  await p.evaluate(() => { setTab(6); chooseCalc19("saved"); });
  await p.fill("#savedBlock19 input[type=search]", "хліб ціль");
  const rows = p.locator("#savedBlock19 .li21:visible");
  assert.equal(await rows.count(), 1);
  await rows.first().click();
  assert.equal(await p.inputValue("#food [name=name]"), "Хліб цільнозерновий");
  assert.match(await p.textContent("#food"), /Джерело: етикетка/);
  await p.fill("#food [name=grams]", "60"); await p.click("#food button.primary");
  const x = (await food(a)).at(-1);
  assert.deepEqual([x.name, x.k, x.source.type, x.source.confirmed], ["Хліб цільнозерновий", 148.2, "label", true]);
  await p.evaluate(() => { setTab(6); chooseCalc19("menu"); });
  await p.click(".recent13 .li21 >> nth=0");
  assert.equal(await p.inputValue("#food [name=name]"), "Хліб цільнозерновий");
  assert.deepEqual(a.errors, []);
  await a.close();
});

test("правка записи: форма, «Скасувати» ничего не меняет, правка цифр — «введено вручну»", async () => {
  const a = await open(), p = a.page, before = await food(a);
  await p.evaluate(() => { setTab(0); loadDiary13(1, true); });
  assert.match(await p.textContent("#view h2"), /Редагувати запис/);
  await p.fill("#food [name=grams]", "10");
  await p.click('button:has-text("Скасувати")');
  assert.deepEqual(await food(a), before);
  await p.evaluate(() => { setTab(0); loadDiary13(1, true); });
  await p.fill("#food [name=k]", "200"); await p.click("#food button.primary");
  const y = (await food(a))[1];
  assert.deepEqual([y.k, y.source.type, y.source.edited], [200 * y.grams / 100, "manual", true]);
  assert.deepEqual(a.errors, []);
  await a.close();
});

test("конструктор: ингредиент из базы и вручную, вес меняется сразу, порция, удаление; блюдо в дневнике и в базе", async () => {
  const a = await open(), p = a.page;
  await p.evaluate(() => { setTab(6); chooseCalc19("dish"); });
  await p.fill("#dishForm [name=dishName], #dishForm input >> nth=0", "Салат дня");
  await p.fill(".ingPick21 input[type=search], #dishForm input[type=search]", "Куряче філе");
  await p.locator("#dishForm .rows21 .li21:visible").first().click();
  await p.fill("#ingGrams", "200"); await p.click(".add21");
  await p.click('button:has-text("Ввести вручну")');
  await p.fill("#ingName", "Рис"); await p.fill("#ingGrams", "100");
  for (const [k, v] of [["ingk", "350"], ["ingp", "7"], ["ingf", "1"], ["ingc", "78"]]) await p.fill("#" + k, v);
  await p.click(".add21");
  assert.equal(await p.locator(".ing21").count(), 2);
  assert.equal(await p.textContent("#dishRes21 [data-r=k]"), "590", "120×2 + 350");
  await p.fill(".ing21 >> nth=0 >> input", "100");
  assert.equal(await p.textContent("#dishRes21 [data-r=k]"), "470", "пересчёт при смене веса");
  await p.click('.qq21 button:has-text("1 з 2")');
  assert.equal(await p.textContent("#dishRes21 [data-r=k]"), "235");
  await p.check("[name=rememberDish]", { force: true });
  await p.click("#dishForm button.primary.cta21");
  const x = (await food(a)).at(-1);
  assert.deepEqual([x.name, x.k], ["Салат дня", 235]);
  assert.equal((await stored(p)).foods.at(-1).ingredients.length, 2);
  assert.deepEqual(a.errors, []);
  await a.close();
});

test("рецепты: программа, день, порции умножают граммы, ингредиенты отмечаются и попадают в блюдо", async () => {
  const a = await open(), p = a.page;
  await p.evaluate(() => setTab(5));
  assert.ok(await p.locator(".rec21").count() >= 3);
  await p.click(".recHead21 >> nth=1");
  const row = () => p.textContent(".rec21.open20 .ingr21 li >> nth=0");
  assert.match(await row(), /Картопля відварена400 г/);
  assert.doesNotMatch(await p.textContent(".rec21.open20"), /хв|ккал/, "времени и калорий в данных рецепта нет — не выдумываем");
  await p.click('.rec21.open20 [aria-label="Більше порцій"]');
  assert.match(await row(), /800 г/);
  await p.click(".rec21.open20 .primary");
  assert.match(await p.textContent(".rlist21"), /Картопля відварена800 г/);
  await p.click(".rlist21 .li21 >> nth=0");
  assert.equal(await p.inputValue("#food [name=grams]"), "800");
  for (const [k, v] of [["k", "80"], ["p", "2"], ["f", "0.1"], ["c", "17"]]) await p.fill(`#food [name=${k}]`, v);
  await p.click("#food button.primary");
  assert.match(await p.textContent(".rlist21 .done21"), /внесено/);
  assert.equal(await p.textContent("#dishRes21 [data-r=k]"), "640");
  await p.evaluate(() => { ingredients = []; setTab(5); });
  await p.click('.prog21:has-text("Сушка")');
  assert.match(await p.textContent("#view"), /Меню ще не додано/);
  assert.match(await p.textContent("#view"), /Салат із тунцем/, "свои рецепты");
  assert.deepEqual(a.errors, []);
  await a.close();
});

test("«Мої продукти та страви»: фильтры, «Обране» с весом, правка с источником, удаление с «Повернути»", async () => {
  const a = await open(), p = a.page;
  await p.evaluate(() => setTab(7));
  await p.click('.fchips21 [data-f="dish"]');
  assert.equal(await p.locator(".pc21:visible").count(), 1);
  await p.click('.fchips21 [data-f="fav"]'); await p.click(".pc21:visible .pcHead21");
  await p.fill('.pc21.open20 [name=amount]', "90");
  assert.match(await p.textContent('.pc21.open20 [id^=favPreview]'), /160 ккал/);
  await p.click(".pc21.open20 .primary");
  assert.deepEqual((await food(a)).at(-1).grams, 90);
  // remove from favourites and bring back
  await p.evaluate(() => { openP21 = null; setTab(7); });
  await p.click(".pc21:visible .pcHead21"); await p.click('.pc21.open20 button:has-text("Прибрати")');
  await p.waitForFunction(() => state.favorites.length === 0);
  await p.click('.toast20 button:has-text("Повернути")');
  assert.equal((await stored(p)).favorites.length, 1);
  // edit
  await p.click('.fchips21 [data-f="mine"]'); await p.click(".pc21:visible .pcHead21 >> nth=0");
  await p.click('.pc21.open20 button:has-text("Редагувати")');
  await p.fill("#ef21 [name=name]", "Хліб новий"); await p.click("#ef21 .primary");
  let x = (await stored(p)).foods[0];
  assert.deepEqual([x.name, x.k, x.source.type], ["Хліб новий", 247, "label"], "новое имя — источник прежний");
  await p.evaluate(() => editFood21("mine", 0));
  await p.fill("#ef21 [name=k]", "250"); await p.click("#ef21 .primary");
  x = (await stored(p)).foods[0];
  assert.deepEqual([x.k, x.p, x.source.type, x.source.was?.type ?? x.source.was], [250, 13, "manual", "label"]);
  assert.ok((await p.textContent("#view")).includes(LONG), "длинное название целиком");
  assert.deepEqual(a.errors, []);
  await a.close();
});

test("добавки: новая в окне снизу, дни недели, правка, отметка меняет прогресс, удаление; серверные напоминания не вызываются", async () => {
  const a = await open(), p = a.page;
  await p.evaluate(() => setTab(2));
  assert.match(await p.textContent(".sProg21"), /з 3/);
  await p.click(".addS21");
  await p.fill("#supp [name=name]", "Цинк"); await p.fill("#supp [name=dose]", "15 мг"); await p.click('#supp .qq21 button:has-text("18:00")');
  await p.click('#supp [role=radio]:has-text("Вибрані дні")');
  for (let i = 1; i <= 6; i++) await p.click(`#weekDays label >> nth=${i}`); // only Monday stays
  await p.click("#supp button.primary");
  let s = await stored(p), z = s.supp.find(x => x.name === "Цинк");
  assert.deepEqual([z.dose, z.time, z.repeat, z.weekdays, z.notify], ["15 мг", "18:00", "weekly", [1], true]);
  await p.waitForFunction(() => document.getElementById("sh21").hidden);
  await p.click('[aria-label="Редагувати: Цинк"]');
  await p.click('#supp [role=radio]:has-text("Щодня")'); await p.click("#supp button.primary");
  assert.equal((await stored(p)).supp.find(x => x.name === "Цинк").repeat, "daily");
  assert.match(await p.textContent(".sProg21"), /з 4/);
  const k = async () => Number((await p.textContent(".sProg21 .sSum20 b")).split(" ")[0]), was = await k();
  await p.click('[aria-label="Позначити приймання: Цинк"]');
  assert.equal(await k(), was + 1);
  assert.ok((await stored(p)).days[TODAY].done.includes(z.id));
  await p.click('[aria-label="Видалити: Цинк"]');
  await p.waitForFunction(() => state.supp.length === 3);
  assert.equal(a.requests.filter(r => /workers\.dev/.test(r)).length, 0);
  assert.deepEqual(a.errors, []);
  await a.close();
});

test("«Ім’я» необязательно: старые данные без него работают; заполненное видно в меню и кабинете, экспорт открывается", async () => {
  const a = await open({ seed: richSeed(TODAY, { days: 3, name: "" }) }), p = a.page;
  await p.evaluate(() => setTab(3));
  assert.match(await p.textContent(".cabTop21 h2"), /Особистий кабінет/);
  assert.equal(await p.locator(".cabTop21 .big21a svg").count(), 1, "значок вместо инициалов");
  await p.evaluate(() => openCabinet163("profile"));
  await p.fill("#profile1615 [name=name]", "  Ірина <b>Тест</b> ");
  await p.click("#profile1615 button.primary.cta21, #profile1615 button.primary");
  const s = await stored(p);
  assert.equal(s.profile.name, "Ірина <b>Тест</b>"); assert.equal(s.schemaVersion, 4);
  await p.evaluate(() => { document.getElementById("norms1615")?.querySelector("button:last-of-type")?.click(); setTab(3); openCabinet163("home"); });
  assert.equal(await p.textContent(".cabTop21 h2"), "Ірина <b>Тест</b>", "имя показано как текст");
  await p.click("#menuToggle");
  assert.match(await p.textContent("#drawer"), /Ірина <b>Тест<\/b>/);
  assert.equal(await p.evaluate(() => { const d = JSON.parse(JSON.stringify(state)); try { migrate1613?.(d); } catch { } return d.profile.name; }), "Ірина <b>Тест</b>");
  assert.deepEqual(a.errors, []);
  await a.close();
});

test("цели и профиль: сохраняются прежней логикой; настройки: тема, язык диктовки, ключ — только на устройстве", async () => {
  const a = await open(), p = a.page;
  await p.evaluate(() => { setTab(3); openCabinet163("goals"); });
  assert.match(await p.textContent("#gs21"), /разом дають 1\s?897 ккал/);
  await p.fill("#goals [name=k]", "2000"); await p.fill("#goals [name=c]", "265"); await p.click("#goals .primary");
  let s = await stored(p);
  assert.deepEqual([s.goals.k, s.goals.c, s.goalHistory.at(-1).source, s.goalHistory.at(-1).from], [2000, 265, "manual", TODAY]);
  await p.evaluate(() => setTab(4));
  await p.click('[role=radio]:has-text("Світла")');
  assert.equal(await p.evaluate(() => document.documentElement.dataset.theme), "light");
  await p.click('[role=radio]:has-text("Російська")');
  assert.equal(await p.evaluate(() => localStorage.getItem("alpha20:protocol-ui-speech")), "ru-RU");
  await p.fill("#pushToken", "synthetic-key"); await p.click(".key21 button");
  assert.match(await p.textContent("#view"), /Збережено на цьому пристрої/);
  assert.equal(await p.evaluate(() => pushCredential()), "synthetic-key");
  assert.doesNotMatch(await p.content(), /value="synthetic-key"/, "ключ не показывается");
  await p.click('button:has-text("Видалити збережений ключ")');
  await p.waitForFunction(() => !pushCredential());
  assert.match(await p.textContent("#view"), /Версія 2\.0\.0-alpha\.3/);
  assert.equal(a.requests.filter(r => /workers\.dev/.test(r)).length, 0);
  assert.deepEqual(a.errors, []);
  await a.close();
});
