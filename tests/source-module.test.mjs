// Source of the numbers (1.16.18), the module on its own: types and their order, the dish of parts takes
// the least reliable source, a manual change keeps the earlier source in «було», old entries are mapped
// without guessing, texts, AI calories of a day. Synthetic data only.
import { test } from "node:test";
import assert from "node:assert/strict";
import { Source, SOURCE_SOURCE } from "./helpers/calc.mjs";

const S = (type, extra = {}) => ({ type, confirmed: false, edited: false, ...extra });

test("модуль чистый: без страницы, хранилища и состояния приложения", () => {
  assert.doesNotMatch(SOURCE_SOURCE, /\b(window|document|localStorage|sessionStorage|fetch|alert|confirm|render|save)\s*[.(]/);
  assert.doesNotMatch(SOURCE_SOURCE, /(?<![.\w])state\./);
});

test("типы по надёжности: етикетка > мережа > база > вручну > ШІ > невідомо", () => {
  assert.deepEqual(Source.TYPES, ["label", "chain", "base", "manual", "ai", "unknown"]);
  assert.deepEqual(Source.TYPES.map(Source.rank), [0, 1, 2, 3, 4, 5]);
  assert.deepEqual(Source.NAMES, { label: "етикетка", chain: "офіційні дані мережі", base: "база продуктів", manual: "введено вручну", ai: "оцінка ШІ", unknown: "невідомо" });
});

test("make и valid: допустимые значения; лишние поля, чужой тип и неправильные флаги отклоняются", () => {
  assert.deepEqual(Source.make("label", { confirmed: true }), S("label", { confirmed: true }));
  assert.deepEqual(Source.make("щось"), S("unknown"), "неизвестный тип → невідомо");
  for (const ok of [S("ai"), S("base", { ref: "off" }), S("chain", { ref: "web", links: ["https://example.com/menu"] }), S("manual", { edited: true, was: S("label", { confirmed: true }) })])
    assert.equal(Source.valid(ok), true, JSON.stringify(ok));
  for (const bad of [null, "ai", [], { type: "ai" }, S("magic"), S("ai", { confirmed: "yes" }), S("base", { ref: "x" }), S("ai", { extra: 1 }),
    S("chain", { links: "https://x" }), S("chain", { links: [1] }), S("manual", { edited: true, was: S("nope") })])
    assert.equal(Source.valid(bad), false, JSON.stringify(bad));
});

test("validEntry: проверяются источник записи, частей и ингредиентов; без источника — допустимо (старые файлы)", () => {
  assert.equal(Source.validEntry({ name: "x", k: 1 }), true);
  assert.equal(Source.validEntry({ name: "x", source: S("ai") }), true);
  assert.equal(Source.validEntry({ name: "x", source: S("bad") }), false);
  assert.equal(Source.validEntry({ name: "x", parts168: [{ name: "a", source: S("ai") }, { name: "b", source: { type: "ai" } }] }), false);
  assert.equal(Source.validEntry({ name: "x", ingredients: [{ name: "a", source: S("base", { ref: "zzz" }) }] }), false);
});

test("блюдо из частей берёт самый ненадёжный источник; есть часть от ИИ — всё блюдо оценка ШІ", () => {
  assert.deepEqual(Source.worst([S("label", { confirmed: true }), S("ai"), S("base")]), S("ai", { ref: "parts" }));
  assert.deepEqual(Source.worst([S("label", { confirmed: true }), S("base", { ref: "off" })]), S("base", { ref: "parts" }));
  assert.deepEqual(Source.worst([S("label", { confirmed: true }), S("chain", { ref: "menu" })]), S("chain", { ref: "parts" }));
  assert.deepEqual(Source.worst([S("manual"), S("base")]), S("manual", { ref: "parts" }));
  assert.deepEqual(Source.worst([S("ai"), S("unknown")]), S("unknown", { ref: "parts" }), "невідомо — последний");
  assert.deepEqual(Source.worst([S("label", { confirmed: true }), S("label", { confirmed: true })]), S("label", { ref: "parts", confirmed: true }), "подтверждено, только если подтверждены все");
  assert.deepEqual(Source.worst([S("label", { confirmed: true }), S("label")]), S("label", { ref: "parts" }));
  assert.deepEqual(Source.worst([S("label"), { type: "broken" }]), S("unknown", { ref: "parts" }), "испорченный источник считается невідомо");
});

test("ручная правка: тип вручну, флаг змінено, прежний источник в «було»; после второй правки «було» — исходный", () => {
  const label = S("label", { confirmed: true });
  const once = Source.edit(label);
  assert.deepEqual(once, S("manual", { edited: true, was: label }));
  assert.deepEqual(Source.edit(once), once, "вторая правка: «було» остаётся етикеткой");
  assert.deepEqual(Source.edit(S("manual")), S("manual", { edited: true, was: S("manual") }));
  assert.deepEqual(Source.edit(S("chain", { ref: "web", links: ["https://example.com"] })), S("manual", { edited: true, was: S("chain", { ref: "web", links: ["https://example.com"] }) }));
});

test("старые записи: переносятся поля блюд от ИИ, остальное — невідомо, ничего не придумывается", () => {
  const L = Source.legacy;
  assert.deepEqual(L({ name: "x", k: 1 }), S("unknown"));
  assert.deepEqual(L({ name: "x", estimated: false }), S("unknown"));
  assert.deepEqual(L({ name: "x", estimated: true }), S("ai"), "старая оценка ИИ без nutritionSource");
  assert.deepEqual(L({ estimated: true, nutritionSource: "ai", menuLinks: [] }), S("ai"));
  assert.deepEqual(L({ estimated: false, nutritionSource: "web", menuLinks: ["https://example.com/menu"] }), S("chain", { ref: "web", links: ["https://example.com/menu"] }));
  assert.deepEqual(L({ estimated: false, nutritionSource: "menu", menuLinks: [] }), S("chain", { ref: "menu" }));
  assert.deepEqual(L({ estimated: true, nutritionSource: "manual", menuLinks: [] }), S("manual", { edited: true, was: S("unknown") }));
  assert.deepEqual(L({ parts168: [{ name: "a", estimated: true }, { name: "b" }] }), S("unknown", { ref: "parts" }));
  assert.deepEqual(L({ parts168: [{ name: "a", estimated: true }, { name: "b", nutritionSource: "menu" }] }), S("ai", { ref: "parts" }));
  assert.deepEqual(L({ name: "x", source: S("base", { ref: "off" }), estimated: true }), S("base", { ref: "off" }), "уже есть источник — не меняется");
});

test("тексты по-украински; «підтверджено» для етикетки; составное блюдо и «було» поясняются", () => {
  const T = Source.text;
  assert.equal(T(S("label", { confirmed: true })), "етикетка · ✓ підтверджено");
  assert.equal(T(S("label")), "етикетка");
  assert.equal(T(S("base", { ref: "builtin" })), "вбудована база продуктів");
  assert.equal(T(S("base", { ref: "off" })), "база Open Food Facts");
  assert.equal(T(S("manual")), "введено вручну");
  assert.equal(T(S("ai")), "оцінка ШІ");
  assert.equal(T(S("chain", { ref: "web" })), "офіційні дані мережі (знайдено в інтернеті, перевір джерело)");
  assert.equal(T(S("chain", { ref: "menu" })), "офіційні дані мережі (таблиця мережі)");
  assert.equal(T(S("unknown")), "невідомо (дані внесено до версії 1.16.18)");
  assert.equal(T(S("manual", { edited: true, was: S("label", { confirmed: true }) })), "змінено вручну · було: етикетка · ✓ підтверджено");
  assert.equal(T(S("ai", { ref: "parts" })), "оцінка ШІ · за найменш надійним складником");
  assert.equal(T({ type: "broken" }), "невідомо (дані внесено до версії 1.16.18)");
  for (const t of Source.TYPES) assert.doesNotMatch(T(S(t)), /[ыэъё]/i, "без русских букв: " + t);
});

test("калории дня от оценок ИИ: блюдо из частей считается по частям; без оценок — ничего", () => {
  const day = [
    { name: "a", k: 100.04, source: S("ai") },
    { name: "b", k: 200, source: S("label", { confirmed: true }) },
    { name: "c", k: 300, source: S("ai", { ref: "parts" }), parts168: [{ name: "c1", k: 120, source: S("ai") }, { name: "c2", k: 180, source: S("base") }] },
    { name: "d", k: 50, estimated: true },                                                  // old entry without source → ШІ
    { name: "e", k: 70, source: S("manual", { edited: true, was: S("ai") }) }                // changed by hand → not AI
  ];
  assert.deepEqual(Source.aiKcal(day), { k: 270.04, count: 3 });
  assert.deepEqual(Source.aiKcal([{ name: "b", k: 200, source: S("base") }]), { k: 0, count: 0 });
  assert.deepEqual(Source.aiKcal([]), { k: 0, count: 0 });
});
