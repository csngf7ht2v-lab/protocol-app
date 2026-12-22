// Synthetic data only. "Version 0" = the format saved by 1.16.12 and older: no schemaVersion,
// and many optional fields simply absent (per100, unit, meal, favorites, notify, weekdays, ...).
export const V0 = {
  goals: { k: 2100, p: 160, f: 70, c: 210 }, // w and target absent
  days: {
    "2026-12-01": {
      food: [
        { name: "Вівсянка", k: 300, p: 10, f: 6, c: 50 },                                     // no unit, no meal, no grams
        { name: "Банан", meal: "Сніданок", k: 106.8, p: 1.3, f: 0.4, c: 27.4, grams: 120, unit: "g", per100: { k: 89, p: 1.1, f: 0.3, c: 22.8 } },
        { name: "Кефір", meal: "Перекус", k: 100, p: 6, f: 5, c: 8, grams: 250, unit: "ml" },
        { name: "Салат", meal: "Обід", k: 150.05, p: 6.11, f: 7.22, c: 8.33, mode: "portion", estimated: true,
          parts168: [{ name: "Овочі", meal: "Обід", k: 100.05, p: 1.11, f: 2.22, c: 3.33, grams: 33 }, { name: "Олія", meal: "Обід", k: 50, p: 5, f: 5, c: 5, grams: 20 }] }
      ],
      water: 1500, done: ["a1"], weight: 82.4
    },
    "2026-12-02": { food: [{ name: "Яйце", meal: "Сніданок", k: 143, p: 12.6, f: 9.5, c: 0.7, grams: 100 }], water: 250 }, // done and weight absent
    "2026-12-03": { water: 0, done: [], weight: 82 }                                            // food absent
  },
  supp: [{ id: "a1", name: "Вітамін D", dose: "1 капсула", time: "08:00" }],                   // repeat, weekdays, notify absent
  foods: [{ name: "Сир 5%", k: 121, p: 17, f: 5, c: 1.8, mode: "100", grams: 100 }],
  favorites: [{ name: "Кава", k: 2, p: 0.1, f: 0, c: 0.3, mode: "portion", grams: "" }],
  customField: { kept: true }                                                                   // unknown fields must survive
};

// What 0 → 1 must give: the same data, schemaVersion 1, and only missing containers filled.
export const V1 = (() => {
  const x = structuredClone(V0);
  x.goals.w = 2500; x.goals.target = 89;
  x.days["2026-12-02"].done = []; x.days["2026-12-02"].weight = null;
  x.days["2026-12-03"].food = [];
  return { schemaVersion: 1, ...x };
})();

// per100 calculated once from a saved portion and its amount (the 1 → 2 rule).
export const per100From = (e, g = e.grams) => Object.fromEntries(["k", "p", "f", "c"].map(k => [k, (Number(e[k]) || 0) * 100 / g]));
// What 1 → 2 must give: per100 + per100Auto added to entries with an amount and without per100;
// a dish of parts gets them on its parts; nothing else changes.
export const V2 = (() => {
  const x = structuredClone(V1);
  x.schemaVersion = 2;
  const d1 = x.days["2026-12-01"].food, d2 = x.days["2026-12-02"].food;
  Object.assign(d1[2], { per100: per100From(d1[2]), per100Auto: true });               // Кефір, 250 ml
  for (const part of d1[3].parts168) Object.assign(part, { per100: per100From(part), per100Auto: true }); // Салат parts
  Object.assign(d2[0], { per100: per100From(d2[0]), per100Auto: true });               // Яйце, 100 g
  return x;
})();
// What 2 → 3 must give (1.16.15): no profile yet, and the goals history with one record — the current
// goals from the earliest date in the data, so past days keep their goals.
export const V3 = (() => {
  const x = structuredClone(V2);
  x.schemaVersion = 3;
  x.profile = null;
  x.goalHistory = [{ from: "2026-12-01", ...x.goals, source: "manual" }];
  return x;
})();
// What 3 → 4 must give (1.16.18): `source` on every entry, part of a dish and saved product; numbers untouched.
// None of these entries says where its numbers came from, so all are «невідомо»; a dish of parts takes
// the least reliable source of its parts (ref "parts").
export const UNKNOWN = Object.freeze({ type: "unknown", confirmed: false, edited: false });
export const V4 = (() => {
  const x = structuredClone(V3);
  x.schemaVersion = 4;
  const d1 = x.days["2026-12-01"].food;
  for (const e of [d1[0], d1[1], d1[2], x.days["2026-12-02"].food[0], x.foods[0], x.favorites[0]]) e.source = { ...UNKNOWN };
  for (const p of d1[3].parts168) p.source = { ...UNKNOWN };
  d1[3].source = { ...UNKNOWN, ref: "parts" };
  return x;
})();
