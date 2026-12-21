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
export async function openApp(browser, { seed, query = "", html, worker, failPremigrate = false, confirm = true, extraStorage, push, scale = 1 } = {}) {
  const ctx = await browser.newContext({ serviceWorkers: "block", acceptDownloads: true, viewport: { width: 390, height: 844 }, deviceScaleFactor: scale });
  const requests = [];
  await ctx.route("**/*", async route => {
    const req = route.request(), url = req.url();
    requests.push(req.method() + " " + url);
    if (url.startsWith(SITE)) {
      const file = decodeURIComponent(url.slice(SITE.length).split("?")[0]) || "index.html";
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
  await ctx.addInitScript(({ seed, failPremigrate, extraStorage }) => {
    if (!sessionStorage.getItem("__seeded")) {
      sessionStorage.setItem("__seeded", "1");
      if (seed !== undefined) localStorage.setItem("protocol-v1", seed);
      for (const [k, v] of Object.entries(extraStorage || {})) localStorage.setItem(k, v);
    }
    if (failPremigrate) {
      const set = Storage.prototype.setItem;
      Storage.prototype.setItem = function (k, v) {
        if (String(k).startsWith("protocol-v1-premigrate-")) throw new DOMException("full", "QuotaExceededError");
        return set.call(this, k, v);
      };
    }
  }, { seed: seed === undefined ? undefined : typeof seed === "string" ? seed : JSON.stringify(seed), failPremigrate, extraStorage });
  const page = await ctx.newPage();
  const errors = [], dialogs = [];
  page.on("pageerror", e => errors.push(String(e)));
  page.on("dialog", d => { dialogs.push(d.type() + ": " + d.message()); d.type() === "confirm" ? (confirm ? d.accept() : d.dismiss()) : d.accept(); });
  await page.goto(SITE + query);
  await page.waitForFunction(() => document.getElementById("view")?.children.length > 0);
  return { ctx, page, errors, dialogs, requests, close: () => ctx.close() };
}

export const stored = page => page.evaluate(() => JSON.parse(localStorage.getItem("protocol-v1")));
export const storageKeys = page => page.evaluate(() => Object.keys(localStorage).sort());
// Runs a function inside the page, where all app functions and variables are reachable.
export const inApp = (page, fn, arg) => page.evaluate(fn, arg);
