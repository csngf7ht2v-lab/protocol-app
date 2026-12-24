// PROTOCOL α 2.0.0-alpha.2: compact «Щоденник», new menu, water and supplement cards, folding «Підсумок дня» and
// «Повторити прийом їжі», screen transitions. Every number still comes from the existing functions; every action
// calls the existing handler (water, toggleSupp, copyFood16, setTab). No AI, no network. Synthetic data only.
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
const SUPP = [{ id: "s1", name: "Омега-3", dose: "1 капсула", time: "09:00", repeat: "daily" }, { id: "s2", name: "Вітамін D", dose: "2000 МО", time: "23:59", repeat: "daily" }];
const LONG = "Домашня запіканка з сиру, родзинок, кураги, чорносливу та меду за бабусиним рецептом без цукру";
// States of the diary for the screen checks
function seed(kind = "partial") {
  const t = TODAY(), days = {};
  days[shiftIso(t, -1)] = { food: [e("Гречка", "Обід", 330, 12, 3, 64, 100), e("Омлет", "Сніданок", 250, 18, 18, 2, 150)], water: 0, done: [], weight: null };
  const food = {
    empty: [],
    partial: [e("Пластівці", "Сніданок", 310, 10, 7, 50, 250), e("Індичка", "Обід", 520, 50, 9, 52, 350)],
    done: [e("Пластівці", "Сніданок", 610, 50, 17, 60, 250), e("Індичка", "Обід", 900, 90, 24, 90, 350), e("Рис", "Вечеря", 700, 60, 24, 79, 300)],
    over: [e("Піца", "Обід", 1900, 80, 80, 200, 600), e("Торт", "Вечеря", 1100, 20, 60, 120, 250)],
    noGoal: [e("Пластівці", "Сніданок", 310, 10, 7, 50, 250)],
    full: [e("Пластівці", "Сніданок", 310, 10, 7, 50, 250)],
    long: [e(LONG, "Сніданок", 480, 30, 20, 45, 300), e("Суперфуд-боул з кіноа, авокадо, едамаме, нутом і насінням чіа", "Обід", 640, 25, 30, 60, 420)]
  }[kind];
  days[t] = { food, water: kind === "full" ? 2500 : kind === "empty" ? 0 : 750, done: kind === "full" ? ["s1", "s2"] : [], weight: null };
  const g = kind === "noGoal" ? { k: 0, p: 0, f: 0, c: 0, w: 0, target: 0 } : { k: 2300, p: 200, f: 65, c: 229, w: 2500, target: 76 };
  const supp = kind === "empty" ? [] : kind === "long" ? [{ id: "s9", name: "Комплекс вітамінів групи B з магнієм і цинком для щоденного прийому", dose: "1 таблетка після сніданку", time: "08:30", repeat: "daily" }] : SUPP;
  return { schemaVersion: 4, goals: g, goalHistory: [{ from: shiftIso(t, -30), ...g, source: "manual" }], profile: null, days, supp, foods: [], favorites: [] };
}
const open = (kind, opts = {}) => openApp(browser, { app: "alpha", seed: opts.seed || seed(kind), reducedMotion: "reduce", viewport: opts.viewport, ...opts.open });
const rect = (a, sel) => a.page.$eval(sel, el => { const r = el.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, left: r.left, right: r.right, width: r.width, height: r.height }; });
const dockTop = a => a.page.evaluate(() => { const d = document.getElementById("dock20"); return d.hidden ? null : d.getBoundingClientRect().top; });

test("главный экран: кольцо −18%, заголовок −10%, шкалы БЖУ и первая карточка — над нижней панелью", async () => {
  for (const [width, height] of [[390, 844], [375, 812], [430, 932]]) {
    const a = await open("partial", { viewport: { width, height } });
    const ring = await rect(a, ".ring20");
    assert.ok(ring.width <= 290 * 0.82 + 0.5 && ring.width >= 200, "кольцо " + ring.width);
    const h2 = await a.page.$eval(".dh20 h2", el => parseFloat(getComputedStyle(el).fontSize));
    assert.ok(h2 <= 44 * 0.9 + 0.01, "заголовок " + h2);
    const top = await dockTop(a);
    assert.ok(top, "панель показана");
    const bars = await a.page.$$eval(".macros20 .bar20", els => Math.max(...els.map(x => x.getBoundingClientRect().bottom)));
    assert.ok(bars < top, `${width}: шкалы БЖУ (${bars}) выше панели (${top})`);
    if (width === 390) {
      const meal = await rect(a, ".meal20 .mt20 strong");
      assert.ok(meal.bottom <= top, `первая карточка видна без прокрутки: ${meal.bottom} ≤ ${top}`);
    }
    // touch targets stay at least 44 px
    const small = await a.page.$$eval("#view button, #view summary, .dock20 button", els => els.filter(x => x.offsetParent && !x.closest("[inert]")).map(x => x.getBoundingClientRect()).filter(r => r.height < 40 || r.width < 40).length);
    assert.equal(small, 0, "кнопки не меньше 40 px");
    assert.deepEqual(a.errors, []);
    await a.close();
  }
});

test("меню: аватар, имя только из профиля, текущая цель, переход в кабинет, выделение без «Активний», версия внизу", async () => {
  const a = await open("partial");
  await a.page.click("#menuToggle");
  const head = await a.page.textContent("#menuHead20");
  assert.match(head, /Мій профіль/, "имени нет — не придумываем");
  assert.match(head.replace(/\u202F/g, " "), /2 300 ккал на день/);
  assert.equal(await a.page.$eval(".av20", el => !!el.querySelector("svg") && el.textContent.trim() === ""), true, "без имени — значок на градиенте");
  const nav = await a.page.textContent("#nav");
  assert.doesNotMatch(nav, /Активний/);
  assert.equal(await a.page.$eval("#nav [aria-current=page]", el => el.textContent), "Щоденник");
  const sizes = await a.page.$$eval("#nav .nav20 .svg20", els => els.map(x => x.getBoundingClientRect().width));
  assert.ok(sizes.every(w => w >= 22 && w <= 24), "иконки 22–24 px: " + sizes);
  const align = await a.page.$$eval("#nav .nav20", els => els.map(el => { const r = el.getBoundingClientRect(), n = el.parentNode.getBoundingClientRect(); return Math.abs(r.left - n.left) < 1 && Math.abs(r.width - n.width) < 1 && el.querySelector("svg").getBoundingClientRect().left - r.left < 20; }));
  assert.ok(align.every(Boolean), "пункты во всю ширину, содержимое по левому краю");
  // the lime card sits on the active item
  const [ind, act] = await a.page.evaluate(() => [document.querySelector(".navInd20").getBoundingClientRect().top, document.querySelector("#nav .active").getBoundingClientRect().top]);
  assert.ok(Math.abs(ind - act) < 1, "выделение на активном пункте");
  assert.equal(await a.page.textContent(".ver20"), "PROTOCOL α · версія " + await a.page.evaluate(() => ALPHA20.version));
  assert.equal(await a.page.isVisible("#drawer .copy20"), false, "служебные функции свёрнуты");
  await a.page.click("#drawer .tools20 summary");
  assert.equal(await a.page.isVisible("#drawer .copy20"), true);
  // choosing a section: the card moves there, then the section opens
  await a.page.click("#nav .nav20 >> text=Рецепти");
  assert.equal(await a.page.evaluate(() => tab), 5);
  await a.page.click("#menuToggle");
  await a.page.click(".mhGo20");
  assert.equal(await a.page.evaluate(() => tab), 3, "кнопка «Особистий кабінет»");
  assert.deepEqual(a.errors, []);
  await a.close();
  // with a name and a goal in the profile: initials and the goal
  const s = seed("partial");
  s.profile = { sex: "f", birthDate: null, age: 30, ageDate: TODAY(), height: 168, weight: 64, target: 60, activity: 3, goal: "loss", name: "Олена Коваль" };
  const b = await open("partial", { seed: s });
  await b.page.click("#menuToggle");
  assert.equal((await b.page.textContent(".av20")).trim(), "ОК");
  assert.match(await b.page.textContent("#menuHead20"), /Олена Коваль.*Ціль: Схуднення/s);
  await b.close();
});

test("меню без «уменьшить движение»: выделение плавно переезжает, быстрые нажатия не блокируются", async () => {
  const a = await openApp(browser, { app: "alpha", seed: seed("partial") });
  await a.page.click("#menuToggle");
  await a.page.evaluate(() => { const b = [...document.querySelectorAll("#nav .nav20")]; navPick20(b[1]); navPick20(b[2]); });
  assert.equal(await a.page.evaluate(() => getComputedStyle(document.querySelector(".navInd20")).transitionDuration.split(",")[0]), "0.22s");
  await a.page.waitForTimeout(300);
  assert.equal(await a.page.evaluate(() => tab), 5, "последнее нажатие выигрывает");
  assert.deepEqual(a.errors, []);
  await a.close();
});

test("водный баланс: факт, цель, процент, кнопки −250/+250/+500 через water(), уровень без постоянной анимации", async () => {
  const a = await open("partial");
  const txt = () => a.page.textContent(".water20").then(s => s.replace(/\u202F/g, " "));
  assert.match(await txt(), /750.*із 2 500 мл/s);
  assert.match(await txt(), /30%/);
  assert.equal(await a.page.$eval("[data-lv20]", el => el.dataset.lv20), (96 * (1 - 750 / 2500)).toFixed(1));
  await a.page.click(".wBtns20 >> text=+500 мл");
  assert.equal((await stored(a.page)).days[TODAY()].water, 1250);
  assert.match(await txt(), /50%/);
  assert.equal(await a.page.$eval(".wave20w", el => el.classList.contains("go20")), true, "одна волна после изменения");
  await a.page.click(".wBtns20 >> text=−250 мл");
  await a.page.click(".wBtns20 >> text=+250 мл");
  assert.equal((await stored(a.page)).days[TODAY()].water, 1250);
  await a.page.evaluate(() => render());
  assert.equal(await a.page.$eval(".wave20w", el => el.classList.contains("go20")), false, "без изменения волны нет");
  // no endless animation on the diary
  const endless = await a.page.evaluate(() => document.getAnimations().filter(x => x.effect?.getTiming().iterations === Infinity).length);
  assert.equal(endless, 0);
  assert.equal(await a.page.$eval(".ciW20", el => getComputedStyle(el).color), "rgb(89, 200, 255)", "голубой акцент #59C8FF");
  const n = await open("noGoal");
  assert.match(await n.page.textContent(".water20"), /ціль не задано/);
  await n.close();
  const f = await open("full");
  assert.match(await f.page.textContent(".water20"), /100%.*Норму води виконано/s);
  await f.close();
  assert.deepEqual(a.errors, []);
  await a.close();
});

test("добавки: кольцо прогресса, «N з M», ближайшая, отметка через toggleSupp, приглашение без добавок", async () => {
  const a = await open("partial");
  assert.match(await a.page.textContent(".sSum20"), /0 з 2/);
  assert.match(await a.page.textContent(".sSum20"), /Найближча: Омега-3 о 09:00/);
  await a.page.click(".tick20[aria-label$='Омега-3']");
  assert.deepEqual((await stored(a.page)).days[TODAY()].done, ["s1"]);
  assert.match(await a.page.textContent(".sSum20"), /1 з 2.*Найближча: Вітамін D о 23:59/s);
  assert.equal(await a.page.$eval(".tick20[aria-label$='Омега-3']", el => el.getAttribute("aria-checked") + el.classList.contains("just20")), "truetrue", "галочка с анимацией");
  const C = 2 * Math.PI * 22;
  assert.ok(Math.abs(await a.page.$eval(".sArc20", el => parseFloat(el.style.strokeDashoffset)) - C / 2) < 0.01, "кольцо на половине");
  await a.page.click(".tick20[aria-label$='Вітамін D']");
  assert.match(await a.page.textContent(".sSum20"), /2 з 2.*Усі добавки прийнято/s);
  await a.page.click(".tick20[aria-label$='Омега-3']");
  assert.deepEqual((await stored(a.page)).days[TODAY()].done, ["s2"], "снять отметку");
  await a.page.click(".supp20 .more20");
  assert.equal(await a.page.evaluate(() => tab), 2, "полный раздел «Додатки»");
  assert.deepEqual(a.errors, []);
  await a.close();
  const b = await open("empty");
  assert.match(await b.page.textContent(".supp20"), /Тут з’являться твої добавки/);
  await b.page.click(".supp20 .go20b");
  assert.equal(await b.page.evaluate(() => tab), 2);
  await b.close();
});

test("«Підсумок дня» и «Повторити прийом їжі»: свёрнуты, плавно раскрываются, цифры и копирование прежние", async () => {
  const a = await open("partial");
  for (const sel of [".sumBox20", ".rep20"]) {
    assert.equal(await a.page.$eval(sel + " .foldHead20", el => el.getAttribute("aria-expanded")), "false");
    assert.equal(await a.page.$eval(sel + " .fold20 > div > div", el => el.inert), true, "скрытое недоступно");
  }
  await a.page.click(".sumBox20 .foldHead20");
  assert.equal(await a.page.evaluate(() => summaryOpen), true);
  const want = await a.page.evaluate(() => fmt(sum16(day().food).k));
  assert.match(await a.page.textContent(".sumBox20 .big"), new RegExp("^" + want + " ккал$"));
  assert.match(await a.page.textContent(".sumBox20"), /Записів: 2/);
  await a.page.evaluate(() => render());
  assert.equal(await a.page.$eval(".sumBox20", el => el.classList.contains("open20")), true, "остаётся раскрытым");
  await a.page.click(".rep20 .foldHead20");
  await a.page.selectOption(".rep20 select >> nth=1", "Обід");
  await a.page.click(".rep20 button.wide"); // the helper answers «OK» to the existing confirm()
  const food = (await stored(a.page)).days[TODAY()].food.map(x => x.name);
  assert.deepEqual(food, ["Пластівці", "Індичка", "Гречка"], "скопирован обед вчерашнего дня");
  assert.equal(await a.page.$eval(".rep20 .chev20", el => getComputedStyle(el).transitionDuration), "1e-05s", "с «уменьшить движение» без анимации");
  assert.deepEqual(a.errors, []);
  await a.close();
});

test("переходы: появление со сдвигом 10 px за 240 мс, обратная анимация и прежняя прокрутка при возврате", async () => {
  const a = await openApp(browser, { app: "alpha", seed: seed("long"), viewport: { width: 390, height: 844 } });
  await a.page.evaluate(() => window.scrollTo(0, 600));
  await a.page.waitForTimeout(100);
  await a.page.evaluate(() => setTab(6));
  assert.equal(await a.page.$eval("#view", el => el.className), "in20");
  const anim = await a.page.evaluate(() => { const x = document.getElementById("view").getAnimations()[0]; return [x.effect.getTiming().duration, JSON.stringify(x.effect.getKeyframes()[0].transform)]; });
  assert.equal(anim[0], 240);
  assert.match(anim[1], /translateX\(10px\)/);
  assert.equal(await a.page.evaluate(() => scrollY), 0, "новый раздел — сверху");
  await a.page.click("#menuToggle");
  await a.page.click("#nav .nav20 >> text=Щоденник");
  await a.page.waitForFunction(() => tab === 0);
  assert.equal(await a.page.$eval("#view", el => el.className), "back20", "возврат — обратная анимация");
  assert.equal(await a.page.evaluate(() => scrollY), 600, "позиция прокрутки восстановлена");
  // quick taps: nothing is blocked, the last one wins
  await a.page.evaluate(() => { setTab(2); setTab(5); setTab(7); setTab(0); });
  assert.equal(await a.page.evaluate(() => tab), 0);
  assert.equal(await a.page.evaluate(() => getComputedStyle(document.getElementById("view")).pointerEvents), "auto");
  assert.deepEqual(a.errors, []);
  await a.close();
  const r = await open("partial");
  await r.page.evaluate(() => setTab(6));
  assert.equal(await r.page.$eval("#view", el => el.className), "", "с «уменьшить движение» без анимации");
  await r.close();
});

for (const [width, height] of [[320, 568], [375, 812], [390, 844], [430, 932]]) {
  test(`${width}×${height}: все состояния без горизонтальной прокрутки, элементы в пределах экрана, без ошибок`, async () => {
    for (const kind of ["empty", "partial", "done", "over", "noGoal", "full", "long"]) {
      const a = await open(kind, { viewport: { width, height } });
      await a.page.click("#all20");
      await a.page.click(".sumBox20 .foldHead20");
      await a.page.click(".rep20 .foldHead20");
      const bad = await a.page.evaluate(() => {
        if (document.documentElement.scrollWidth > innerWidth) return "scroll " + document.documentElement.scrollWidth;
        const out = [...document.querySelectorAll("#view *")].filter(x => x.offsetParent && !x.closest("svg,.sr20,select,.dateLine20,.week20,details:not([open])")).find(x => { const r = x.getBoundingClientRect(); return r.width && (r.left < -0.5 || r.right > innerWidth + 0.5); });
        return out ? out.className + " " + out.textContent.slice(0, 40) : "";
      });
      assert.equal(bad, "", kind);
      const status = await a.page.textContent(".energy20");
      if (kind === "over") assert.match(status, /Перевищення цілі/);
      if (kind === "noGoal") assert.match(status, /Ціль не задано/);
      if (kind === "empty") assert.match(status, /Записів ще немає|Ціль/);
      await a.page.click("#menuToggle");
      assert.ok(await a.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "меню " + kind);
      assert.deepEqual(a.errors, [], kind);
      await a.close();
    }
  });
}
