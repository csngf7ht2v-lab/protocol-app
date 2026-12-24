// Opens the app (index.html from this repository) in headless Chromium.
// The page is served at its real address (GitHub Pages) from local files; every other
// request is blocked, except the cloud test Worker, which can be answered by the Worker
// code from worker/index.js running in this process (see worker/test/harness.mjs).
import { chromium } from "playwright";
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
export const SITE = "https://csngf7ht2v-lab.github.io/protocol-app/";
export const CLOUD = "https://protocol-push-test.ralliane1701.workers.dev";
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".json": "application/json", ".svg": "image/svg+xml" };

export const launch = () => chromium.launch();

// seed: object or string put into localStorage['protocol-v1'] once, before the first load.
// failPremigrate: localStorage refuses to save the pre-migration copy (like a full device).
// worker: result of startWorker() to answer the cloud test Worker; otherwise it is offline.
// confirm: answer for confirm() dialogs (default true).
// push: fake answers of the main server (PUSH_URL), (method, path, body) => { status, json }; otherwise it is offline.
export const PUSH = "https://protocol-push.ralliane1701.workers.dev";
// scale: screen pixel ratio (2 for sharp screenshots a person looks at).
// app: "alpha" opens the test build alpha/index.html at …/protocol-app/alpha/; seed then goes to its own key
// (ALPHA_NS + "protocol-v1"), and extraStorage keys are written as given (e.g. the working version's "protocol-v1").
// viewport, reducedMotion: browser window size and the "reduce motion" setting.
// robot (alpha only): α asks with its own dialogs instead of confirm()/alert()/prompt(). Like the browser dialogs of the
// working version, they are written to `dialogs` and answered: confirm by `confirm`, prompt by `answer` (typed, then «OK»).
// robot: false leaves them open, for tests and screenshots of the dialogs themselves. Messages (toasts) are written always.
export const ALPHA_NS = "alpha20:";
export async function openApp(browser, { seed, query = "", html, worker, failPremigrate = false, confirm = true, extraStorage, push, scale = 1, app, viewport = { width: 390, height: 844 }, reducedMotion, robot = true, answer = "" } = {}) {
  const alpha = app === "alpha", dataKey = (alpha ? ALPHA_NS : "") + "protocol-v1";
  const ctx = await browser.newContext({ serviceWorkers: "block", acceptDownloads: true, viewport, deviceScaleFactor: scale, ...(reducedMotion ? { reducedMotion } : {}) });
  const requests = [];
  await ctx.route("**/*", async route => {
    const req = route.request(), url = req.url();
    requests.push(req.method() + " " + url);
    if (url.startsWith(SITE)) {
      let file = decodeURIComponent(url.slice(SITE.length).split("?")[0]) || "index.html";
      if (file.endsWith("/")) file += "index.html";
      if (file === "index.html" && html) return route.fulfill({ status: 200, contentType: TYPES[".html"], body: html });
      const p = path.join(ROOT, file);
      if (!p.startsWith(ROOT) || !existsSync(p)) return route.fulfill({ status: 404, body: "" });
      return route.fulfill({ status: 200, contentType: TYPES[path.extname(p)] || "application/octet-stream", body: readFileSync(p) });
    }
    if (url.startsWith(CLOUD) && worker) {
      const h = req.headers();
      const r = await worker.fetch(new Request(url, { method: req.method(), headers: { ...(h.authorization ? { Authorization: h.authorization } : {}), ...(h["content-type"] ? { "Content-Type": h["content-type"] } : {}), Origin: "https://csngf7ht2v-lab.github.io" },
        body: ["GET", "HEAD", "OPTIONS"].includes(req.method()) ? undefined : req.postDataBuffer() }));
      return route.fulfill({ status: r.status, headers: Object.fromEntries(r.headers), body: Buffer.from(await r.arrayBuffer()) });
    }
    if (url.startsWith(PUSH) && push) {
      const r = await push(req.method(), url.slice(PUSH.length), req.postData());
      if (r) return route.fulfill({ status: r.status || 200, contentType: "application/json", headers: { "Access-Control-Allow-Origin": "*" }, body: JSON.stringify(r.json ?? {}) });
    }
    return route.abort("internetdisconnected");
  });
  await ctx.addInitScript(({ seed, failPremigrate, extraStorage, dataKey }) => {
    if (!sessionStorage.getItem("__seeded")) {
      sessionStorage.setItem("__seeded", "1");
      if (seed !== undefined) localStorage.setItem(dataKey, seed);
      for (const [k, v] of Object.entries(extraStorage || {})) localStorage.setItem(k, v);
    }
    if (failPremigrate) {
      const set = Storage.prototype.setItem;
      Storage.prototype.setItem = function (k, v) {
        if (String(k).startsWith(dataKey + "-premigrate-")) throw new DOMException("full", "QuotaExceededError");
        return set.call(this, k, v);
      };
    }
  }, { seed: seed === undefined ? undefined : typeof seed === "string" ? seed : JSON.stringify(seed), failPremigrate, extraStorage, dataKey });
  const page = await ctx.newPage();
  const errors = [], dialogs = [];
  page.on("pageerror", e => errors.push(String(e)));
  page.on("dialog", d => { dialogs.push(d.type() + ": " + d.message()); d.type() === "confirm" ? (confirm ? d.accept() : d.dismiss()) : d.accept(); });
  if (alpha) {
    await page.exposeFunction("__dialog21", t => { dialogs.push(t); });
    await page.addInitScript(({ robot, confirm, answer }) => {
      const seen = new WeakSet();
      const look = () => {
        for (const t of document.querySelectorAll(".toast20")) if (!seen.has(t)) { seen.add(t); __dialog21("alert: " + t.querySelector(".tTx21").textContent); }
        for (const d of document.querySelectorAll(".dlgWrap21[data-kind21]")) if (!seen.has(d)) {
          seen.add(d); __dialog21(d.dataset.kind21 + ": " + [...d.querySelectorAll("h3,p")].map(x => x.textContent).join("\n"));
          if (!robot) continue;
          const f = d.querySelector("form"), no = f.querySelector("[data-no]");
          if (d.dataset.kind21 === "confirm" && !confirm) { no.click(); continue; }
          if (f.elements.v) f.elements.v.value = answer;
          f.requestSubmit();
        }
      };
      new MutationObserver(look).observe(document, { childList: true, subtree: true });
    }, { robot, confirm, answer });
  }
  page.__dataKey = dataKey;
  await page.goto(SITE + (alpha ? "alpha/" : "") + query);
  await page.waitForFunction(() => document.getElementById("view")?.children.length > 0);
  return { ctx, page, errors, dialogs, requests, close: () => ctx.close() };
}

export const stored = page => page.evaluate(k => JSON.parse(localStorage.getItem(k)), page.__dataKey || "protocol-v1");
export const storageKeys = page => page.evaluate(() => Object.keys(localStorage).sort());
// Runs a function inside the page, where all app functions and variables are reachable.
export const inApp = (page, fn, arg) => page.evaluate(fn, arg);
