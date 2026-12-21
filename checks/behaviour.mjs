// Behaviour checks of the theme, in a real browser. Run from the repository root after building
// the sample into sample/public (see README.md):
//   NODE_PATH="$(npm root -g)" node checks/behaviour.mjs [--dir <built site>]
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { CHECK_ROOT, open } from "./serve.mjs";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const here = dirname(fileURLToPath(import.meta.url));
const argDir = process.argv.indexOf("--dir");
const dir = argDir > 0 ? resolve(process.argv[argDir + 1]) : join(here, "../sample/public");
const fixtures = join(here, "fixtures");
const INSTALL = `${CHECK_ROOT}dev/start/install/`;

const checks = [];
const check = (name, fn) => checks.push([name, fn]);
const expect = (cond, detail) => { if (!cond) throw new Error(detail); };
const eq = (a, b, what) => expect(a === b, `${what}: expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);

let browser;
async function visit(url, opts = {}) {
  const s = await open(browser, { dir, files: { "versions.json": join(fixtures, "versions.json") }, ...opts });
  await s.page.goto(url);
  return s;
}

check("the scheme button cycles auto, light and dark and keeps the choice", async () => {
  const { page, context } = await visit(INSTALL);
  const btn = page.locator("#theme-toggle");
  const state = async () => ({
    theme: await page.evaluate(() => document.documentElement.getAttribute("data-theme")),
    text: (await page.locator("#theme-name").textContent()).trim(),
    stored: await page.evaluate(() => localStorage.getItem("os-theme")),
  });
  let s = await state();
  eq(s.text, "auto", "first text");
  await btn.click();
  s = await state();
  eq(s.theme, "light", "data-theme after one click"); eq(s.text, "light", "text"); eq(s.stored, "light", "stored");
  await btn.click();
  s = await state();
  eq(s.theme, "dark", "data-theme after two clicks"); eq(s.text, "dark", "text"); eq(s.stored, "dark", "stored");
  // Reload: dark before theme.js runs. The page is loaded with scripts of theme.js blocked.
  await page.route("**/theme.js", (r) => r.abort());
  await page.reload();
  eq(await page.evaluate(() => document.documentElement.getAttribute("data-theme")), "dark", "data-theme on reload");
  eq(await page.evaluate(() => getComputedStyle(document.body).backgroundColor), "rgb(19, 20, 18)", "dark background on reload");
  await page.unroute("**/theme.js");
  await page.reload();
  await page.locator("#theme-toggle").click();
  s = await state();
  eq(s.theme, null, "data-theme after three clicks"); eq(s.text, "auto", "text"); eq(s.stored, null, "stored");
  await context.close();
});

check("copy says Copied in text", async () => {
  const { page, context } = await visit(INSTALL);
  await context.grantPermissions(["clipboard-read", "clipboard-write"], { origin: CHECK_ROOT.replace(/\/$/, "") });
  const btn = page.locator(".code .copy").first();
  eq((await btn.textContent()).trim(), "Copy", "before");
  await btn.click();
  await page.waitForFunction(() => document.querySelector(".code .copy").textContent === "Copied");
  const clip = await page.evaluate(() => navigator.clipboard.readText());
  expect(clip.startsWith("cargo build -p openseat-hub"), `clipboard holds ${JSON.stringify(clip.slice(0, 40))}`);
  await page.waitForFunction(() => document.querySelector(".code .copy").textContent === "Copy", null, { timeout: 4000 });
  await context.close();
});

check("the menu opens the sidebar below 800 px", async () => {
  const { page, context } = await visit(INSTALL, { width: 375 });
  expect(!(await page.locator("#sidebar").isVisible()), "the sidebar is shown before the click");
  const btn = page.locator(".menu-toggle");
  eq(await btn.getAttribute("aria-expanded"), "false", "aria-expanded before");
  await btn.click();
  expect(await page.locator("#sidebar").isVisible(), "the sidebar is hidden after the click");
  eq(await btn.getAttribute("aria-expanded"), "true", "aria-expanded after");
  await context.close();
});

check("a wide table is a named region a keyboard can reach", async () => {
  const { page, context } = await visit(`${CHECK_ROOT}dev/start/long/`, { width: 320 });
  const box = page.locator("article .table-wrap", { hasText: "Authentication" });
  eq(await box.getAttribute("tabindex"), "0", "tabindex");
  eq(await box.getAttribute("role"), "region", "role");
  expect(((await box.getAttribute("aria-label")) || "").length > 0, "no aria-label");
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
  expect(!overflow, "the page scrolls sideways");
  await box.focus();
  expect(await box.evaluate((e) => e === document.activeElement), "the box cannot take focus");
  await context.close();
});

check("the tabs follow the keyboard", async () => {
  const { page, context } = await visit(`${CHECK_ROOT}dev/start/systems/`);
  const tabs = page.locator('[role="tab"]');
  eq(await tabs.count(), 2, "tab count");
  await tabs.first().focus();
  eq(await tabs.nth(0).getAttribute("aria-selected"), "true", "first selected at the start");
  await page.keyboard.press("ArrowRight");
  eq(await tabs.nth(1).getAttribute("aria-selected"), "true", "second selected");
  eq(await tabs.nth(0).getAttribute("aria-selected"), "false", "first not selected");
  expect(await page.locator('[role="tabpanel"]').nth(1).isVisible(), "second panel hidden");
  expect(!(await page.locator('[role="tabpanel"]').nth(0).isVisible()), "first panel shown");
  await page.keyboard.press("End");
  eq(await tabs.nth(1).getAttribute("aria-selected"), "true", "End keeps the last");
  await page.keyboard.press("Home");
  eq(await tabs.nth(0).getAttribute("aria-selected"), "true", "Home selects the first");
  await context.close();
});

check("the wordmark matches the main website", async () => {
  const { page, context } = await visit(INSTALL);
  const name = await page.locator(".wordmark-name").evaluate((e) => { const c = getComputedStyle(e); return { w: c.fontWeight, s: c.fontSize, f: c.fontFamily }; });
  eq(name.w, "700", "name weight"); eq(name.s, "21.6px", "name size");
  expect(name.f.startsWith('"Iowan Old Style"'), `name family ${name.f}`);
  const ipa = await page.locator(".wordmark-ipa").evaluate((e) => { const c = getComputedStyle(e); return { s: c.fontSize, f: c.fontFamily, c: c.color, role: e.getAttribute("role"), label: e.getAttribute("aria-label") }; });
  eq(ipa.s, "15.2px", "ipa size");
  expect(ipa.f.startsWith('"Charis SIL"'), `ipa family ${ipa.f}`);
  const muted = await page.evaluate(() => { const d = document.createElement("i"); d.style.color = "var(--os-muted)"; document.body.appendChild(d); const c = getComputedStyle(d).color; d.remove(); return c; });
  eq(ipa.c, muted, "ipa colour");
  eq(ipa.role, "img", "ipa role"); eq(ipa.label, "pronounced open seat", "ipa label");
  await context.close();
});

check("a callout says its kind in words", async () => {
  const { page, context } = await visit(`${CHECK_ROOT}dev/start/systems/`);
  const install = await visit(INSTALL);
  const seen = new Map();
  for (const p of [page, install.page]) {
    for (const c of await p.locator(".callout").all()) {
      eq(await c.getAttribute("role"), "note", "callout role");
      const kind = (await c.getAttribute("class")).replace("callout", "").trim();
      seen.set(kind, (await c.locator(".callout-title").textContent()).trim());
    }
  }
  eq(seen.get("note"), "Note", "note word"); eq(seen.get("tip"), "Tip", "tip word");
  eq(seen.get("warning"), "Warning", "warning word"); eq(seen.get("danger"), "Do not do this", "danger title");
  await context.close(); await install.context.close();
});

try {
  browser = await chromium.launch();
  let failed = 0;
  for (const [name, fn] of checks) {
    try {
      await fn();
      console.log(`ok   ${name}`);
    } catch (e) {
      failed++;
      console.log(`FAIL ${name}: ${e.message}`);
    }
  }
  await browser.close();
  process.exit(failed ? 1 : 0);
} catch (e) {
  console.log(`FAIL setup: ${e.message}`);
  process.exit(1);
}
