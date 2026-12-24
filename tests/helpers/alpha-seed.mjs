// Synthetic data for the alpha screens: 60 days of food, water, weight, supplements, products, a profile.
export const isoDay = (iso, n) => { const d = new Date(iso + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const src = { type: "manual", confirmed: false, edited: false }, ai = { type: "ai", confirmed: false, edited: false };
export const item = (name, meal, k, p, f, c, grams, source = src) => ({ name, meal, k, p, f, c, grams, unit: "g", mode: "100", per100: { k: k * 100 / grams, p: p * 100 / grams, f: f * 100 / grams, c: c * 100 / grams }, source });
export const LONG = "Домашня запіканка з сиру, родзинок, кураги, чорносливу та меду за бабусиним рецептом без цукру";
export function richSeed(today, { days = 60, name = "Олена Коваль", many = false } = {}) {
  const D = {};
  for (let i = days; i >= 0; i--) {
    const w = 1 + Math.sin(i * 1.7) * 0.13 + (i % 9 === 4 ? 0.2 : 0);
    if (i % 11 === 7) continue; // a day without entries
    D[isoDay(today, -i)] = { food: [
      item("Пластівці з ягодами", "Сніданок", 420 * w, 18 * w, 11 * w, 62 * w, 250), item("Індичка з рисом", "Обід", 610 * w, 52 * w, 14 * w, 66 * w, 380),
      ...(i ? [item("Лосось із картоплею", "Вечеря", 640 * w, 44 * w, 27 * w, 51 * w, 360, ai)] : []), item("Йогурт", "Перекус", 190 * w, 16 * w, 6 * w, 18 * w, 200)
    ], water: 1500 + (i % 5) * 250, done: i % 3 ? ["s1", "s2"] : ["s1"], weight: i % 4 === 0 ? Math.round((71.4 - (days - i) * 0.055 + Math.sin(i) * 0.35) * 10) / 10 : null };
  }
  const g = { k: 1900, p: 115, f: 53, c: 240, w: 2000, target: 64 };
  const ing = [{ name: "Тунець", unit: "g", grams: 160, k: 116, p: 26, f: 1, c: 0, source: src }, { name: "Огірок", unit: "g", grams: 120, k: 15, p: 0.7, f: 0.1, c: 3.6, source: src }];
  const foods = [{ name: "Хліб цільнозерновий", mode: "100", grams: 100, unit: "g", k: 247, p: 13, f: 3.4, c: 41, source: { type: "label", confirmed: true, edited: false } },
    { name: "Салат із тунцем", mode: "100", grams: 100, unit: "g", k: 72.7, p: 15.2, f: 0.6, c: 1.5, ingredients: ing, yield: 280, source: src }, { name: LONG, mode: "100", grams: 100, unit: "g", k: 212, p: 11, f: 8, c: 24, source: src }];
  if (many) for (let i = 0; i < 300; i++) foods.push({ name: "Продукт " + (i + 1), mode: "100", grams: 100, unit: "g", k: 100 + i, p: 5, f: 3, c: 12, source: src });
  return { schemaVersion: 4, goals: g, goalHistory: [{ from: isoDay(today, -days), ...g, source: "profile", maintenance: 2150 }],
    profile: { ...(name ? { name } : {}), sex: "f", birthDate: null, age: 31, ageDate: today, height: 168, weight: 68, target: 64, activity: 3, goal: "loss" }, days: D,
    supp: [{ id: "s1", name: "Омега-3", dose: "1 капсула", time: "09:00", repeat: "daily", weekdays: [], notify: true }, { id: "s2", name: "Вітамін D", dose: "2000 МО", time: "13:30", repeat: "daily", weekdays: [], notify: true }, { id: "s3", name: "Магній", dose: "200 мг перед сном", time: "21:30", repeat: "weekly", weekdays: [0, 1, 2, 3, 4, 5, 6], notify: false }],
    foods, favorites: [{ name: "Сирники", k: 320, p: 24, f: 12, c: 28, grams: 180, unit: "g", mode: "portion", per100: { k: 177.8, p: 13.3, f: 6.7, c: 15.6 }, source: src }] };
}
// Every screen of the app: name → what opens it (runs in the page).
export const SCREENS = {
  "Щоденник": () => setTab(0),
  "Калькулятор": () => setTab(6),
  "Фото страви": () => { setTab(6); chooseCalc19("plate"); },
  "Штрихкод": () => { setTab(6); chooseCalc19("barcode"); },
  "База продуктів": () => { setTab(6); chooseCalc19("saved"); },
  "Фото етикетки": () => { setTab(6); chooseCalc19("photo"); },
  "Ручне введення": () => { setTab(6); chooseCalc19("manual"); },
  "Конструктор": () => { setTab(6); ingredients = [{ name: "Куряче філе", unit: "g", grams: 200, k: 120, p: 22.5, f: 2.6, c: 0, source: Source1618.make("base", { ref: "builtin" }) }, { name: "Рис білий", unit: "g", grams: 80, k: 365, p: 7.1, f: 0.7, c: 80, source: Source1618.make("manual") }]; dishName = "Курка з рисом"; chooseCalc19("dish"); },
  "Конструктор: інгредієнт": () => { setTab(6); ingredients = []; chooseCalc19("dish"); ingFrom21(1); },
  "Редагування запису": () => { setTab(0); loadDiary13(0, true); },
  "Продукти": () => { q21 = ""; f21 = "all"; setTab(7); },
  "Продукт відкрито": () => { q21 = ""; f21 = "all"; setTab(7); document.querySelector(".pcHead21").click(); },
  "Редагування продукту": () => { setTab(7); editFood21("mine", 0); },
  "Рецепти": () => { recOpen21 = 1; setTab(5); },
  "Рецепти: порожній день": () => { recOpen21 = null; recipeDay18 = 3; setTab(5); recipeDay18 = 1; },
  "Інгредієнт рецепта": () => { ingredients = []; openRecipe18(1); setTimeout(() => scanIngredient18(0), 0); },
  "Добавки": () => setTab(2),
  "Форма добавки": () => { setTab(2); openSupp21("s3"); },
  "Прогрес": () => { setTab(3); openCabinet163("progress"); },
  "Кабінет": () => setTab(3),
  "Профіль": () => { setTab(3); openCabinet163("profile"); },
  "Цілі": () => { setTab(3); openCabinet163("goals"); },
  "Мої дані": () => { setTab(3); openCabinet163("data"); },
  "Налаштування": () => setTab(4)
};
