// Behaviour checks of the theme, in a real browser. Run from the repository root after building
// the sample into sample/public (see README.md):
//   NODE_PATH="$(npm root -g)" node checks/behaviour.mjs [--sample <sample>] [--dir <built site>]
// <sample> is sample (the default) or samples/second.
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { CHECK_ROOT, open } from "./serve.mjs";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const here = dirname(fileURLToPath(import.meta.url));
const arg = (name, fallback) => {
  const i = process.argv.indexOf(name);
  return i < 0 ? fallback : process.argv[i + 1];
};
// What each sample shows where both have the same feature.
const SAMPLES = {
  sample: {
    code: "cargo build -p openseat-hub", query: "init-admin", found: "/start/install/",
    products: "OpenSeat Hub|OpenSeat Registry", h1: "True Open Seat Hub", cards: 3, newest: 1,
  },
  "samples/second": {
    code: "sample-registry serve", query: "sample-registry", found: "/start/install/",
    products: "Sample Hub|Sample Registry", h1: "Sample Registry", cards: 2, newest: 0,
  },
};
const sample = arg("--sample", "sample").replace(/\/$/, "");
const want = SAMPLES[sample];
if (!want) {
  console.error(`there are no checks for ${sample}; --sample is one of ${Object.keys(SAMPLES).join(", ")}`);
  process.exit(2);
}
const dir = resolve(arg("--dir", join(here, "..", sample, "public")));
const fixtures = join(here, "fixtures");
const INSTALL = `${CHECK_ROOT}dev/start/install/`;

const checks = [];
// A check runs on the first sample; one marked BOTH runs on each sample, SECOND only on the second.
const FIRST = ["sample"], SECOND = ["samples/second"], BOTH = [...FIRST, ...SECOND];
const check = (name, fn, on = FIRST) => { if (on.includes(sample)) checks.push([name, fn]); };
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
}, BOTH);

check("copy says Copied in text", async () => {
  const { page, context } = await visit(INSTALL);
  await context.grantPermissions(["clipboard-read", "clipboard-write"], { origin: CHECK_ROOT.replace(/\/$/, "") });
  const btn = page.locator(".code .copy").first();
  eq((await btn.textContent()).trim(), "Copy", "before");
  await btn.click();
  await page.waitForFunction(() => document.querySelector(".code .copy").textContent === "Copied");
  const clip = await page.evaluate(() => navigator.clipboard.readText());
  expect(clip.startsWith(want.code), `clipboard holds ${JSON.stringify(clip.slice(0, 40))}`);
  await page.waitForFunction(() => document.querySelector(".code .copy").textContent === "Copy", null, { timeout: 4000 });
  await context.close();
}, BOTH);

check("the menu opens the sidebar below 800 px", async () => {
  const { page, context } = await visit(INSTALL, { width: 375 });
  expect(!(await page.locator("#sidebar").isVisible()), "the sidebar is shown before the click");
  const btn = page.locator(".menu-toggle");
  eq(await btn.getAttribute("aria-expanded"), "false", "aria-expanded before");
  await btn.click();
  expect(await page.locator("#sidebar").isVisible(), "the sidebar is hidden after the click");
  eq(await btn.getAttribute("aria-expanded"), "true", "aria-expanded after");
  await context.close();
}, BOTH);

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

check("search finds the install page from a command", async () => {
  const { page, context } = await visit(`${CHECK_ROOT}dev/`);
  await page.locator("#q").fill(want.query);
  await page.waitForSelector("#search-results a");
  const first = await page.locator("#search-results a").first().getAttribute("href");
  expect(first.endsWith(want.found), `the first result is ${first}`);
  expect(/^\d+ results?$/.test((await page.locator("#search-status").textContent()).trim()), "the live region has no count");
  await page.keyboard.press("ArrowDown");
  expect(await page.evaluate(() => document.activeElement.closest("#search-results") !== null), "ArrowDown did not reach the results");
  await page.keyboard.press("Escape");
  eq(await page.locator("#q").inputValue(), "", "field after Escape");
  expect(!(await page.locator("#search-results").isVisible()), "the list is still shown after Escape");
  await context.close();
}, BOTH);

check("search works at 320 px with the keyboard alone", async () => {
  const { page, context } = await visit(`${CHECK_ROOT}dev/start/long/`, { width: 320 });
  await page.keyboard.press("/");
  expect(await page.evaluate(() => document.activeElement.id === "q"), "/ did not focus the field");
  await page.keyboard.type("backend");
  await page.waitForSelector("#search-results a");
  await page.keyboard.press("ArrowDown");
  const before = page.url();
  await Promise.all([page.waitForURL((u) => u.href !== before), page.keyboard.press("Enter")]);
  await page.waitForLoadState("load");
  expect(!(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)), "the page scrolls sideways");
  await context.close();
});

check("the switcher keeps the path", async () => {
  const { page, context } = await visit(INSTALL);
  await page.waitForFunction(() => document.querySelectorAll("#version option").length === 3);
  await page.selectOption("#version", { label: "0.1" });
  await page.waitForTimeout(300);
  eq(page.url(), INSTALL, "the choice alone must not navigate");
  await page.locator(".version-go").click();
  await page.waitForURL(`${CHECK_ROOT}0.1/start/install/`).catch(() => {});
  eq(page.url(), `${CHECK_ROOT}0.1/start/install/`, "location");
  await context.close();
});

check("ArrowDown on the version select does not navigate", async () => {
  const { page, context } = await visit(INSTALL);
  await page.waitForFunction(() => document.querySelectorAll("#version option").length === 3);
  await page.locator("#version").focus();
  await page.keyboard.press("ArrowDown");
  await page.waitForTimeout(400);
  eq(page.url(), INSTALL, "location after ArrowDown");
  await page.keyboard.press("Enter");
  await page.waitForURL(`${CHECK_ROOT}0.2/start/install/`);
  await context.close();
});

check("Enter in the search field keeps the query", async () => {
  const { page, context } = await visit(INSTALL);
  await page.locator("#q").fill("zzzzqqq");
  await page.keyboard.press("Enter");
  await page.waitForTimeout(300);
  eq(page.url(), INSTALL, "location"); eq(await page.locator("#q").inputValue(), "zzzzqqq", "query");
  await context.close();
}, BOTH);

check("a subsection appears in the sidebar and the pager walks to it", async () => {
  const { page, context } = await visit(`${CHECK_ROOT}dev/project/about/`);
  const links = await page.locator("#sidebar a").evaluateAll((as) => as.map((a) => [a.textContent.trim(), a.getAttribute("href")]));
  expect(links.some(([t, h]) => t === "Changelog" && h === `${CHECK_ROOT}dev/project/changelog/`), "the changelog subsection is not in the sidebar");
  eq((await page.locator(".pager a.next").textContent()).replace("Next", "").trim(), "Changelog", "next");
  const f = await page.locator(".site-footer a", { hasText: "Changelog" }).getAttribute("href");
  eq(f, `${CHECK_ROOT}dev/project/changelog/`, "footer link resolved");
  await context.close();
});

check("a release page names the newest version", async () => {
  const tmp = mkdtempSync(join(tmpdir(), "release-"));
  mkdirSync(join(tmp, "sample"));
  for (const d of ["config.toml", "content", "static"]) if (existsSync(join(here, "../sample", d))) cpSync(join(here, "../sample", d), join(tmp, "sample", d), { recursive: true });
  mkdirSync(join(tmp, "sample/data")); mkdirSync(join(tmp, "sample/themes"));
  symlinkSync(join(here, ".."), join(tmp, "sample/themes/site-theme"));
  writeFileSync(join(tmp, "sample/data/build.toml"), `version = "0.1"\ncommit = "abcdef0"\nsite_root = "${CHECK_ROOT}"\n`);
  execFileSync(process.env.ZOLA || "zola", ["--root", join(tmp, "sample"), "build", "--base-url", `${CHECK_ROOT}0.1/`, "-o", join(tmp, "public")], { stdio: "pipe" });
  const { page, context } = await visit(`${CHECK_ROOT}0.1/start/systems/`, { dir: join(tmp, "public"), mount: "0.1/" });
  await page.waitForFunction(() => document.querySelector(".version-note").textContent.includes("The newest is 0.2."));
  eq((await page.locator(".version-note").textContent()).trim(), "This is version 0.1. The newest is 0.2.", "note");
  await context.close();
  rmSync(tmp, { recursive: true, force: true });
});

check("the products menu lists the other products", async () => {
  const { page, context } = await visit(INSTALL);
  await page.locator(".products summary").click();
  const names = await page.locator(".products a").allTextContents();
  eq(names.join("|"), want.products, "products");
  await context.close();
}, BOTH);

check("the landing page shows entry points and the newest changes", async () => {
  const { page, context } = await visit(`${CHECK_ROOT}dev/`);
  eq(await page.locator(".card").count(), want.cards, "cards");
  eq(await page.locator("h1").textContent(), want.h1, "h1");
  eq(await page.locator("#newest-changes").count(), want.newest, "Newest changes");
  await context.close();
}, BOTH);

check("the product's accent colours the links and the focus ring, in each scheme", async () => {
  const colours = async (page) => {
    await page.locator("article .callout a").first().focus();
    return page.evaluate(() => {
      const link = getComputedStyle(document.querySelector("article .callout a"));
      return { link: link.color, edge: getComputedStyle(document.querySelector(".callout.note")).borderLeftColor, ring: link.outlineColor };
    });
  };
  const light = "rgb(10, 90, 138)", dark = "rgb(126, 195, 240)";
  for (const [scheme, stored, colour] of [["light", null, light], ["dark", null, dark], ["light", "dark", dark], ["dark", "light", light]]) {
    const { page, context } = await visit(INSTALL, { scheme });
    if (stored) {
      await page.evaluate((v) => localStorage.setItem("os-theme", v), stored);
      await page.reload();
    }
    const c = await colours(page);
    const at = `system ${scheme}, chosen ${stored || "auto"}`;
    eq(c.link, colour, `link, ${at}`); eq(c.edge, colour, `callout edge, ${at}`); eq(c.ring, colour, `focus ring, ${at}`);
    await context.close();
  }
}, SECOND);

check("a product with no pronunciation and no build data shows neither", async () => {
  const { page, context } = await visit(INSTALL);
  eq((await page.locator(".wordmark").textContent()).replace(/\s+/g, " ").trim(), "Registry Registry docs", "wordmark");
  eq(await page.locator(".wordmark-ipa, .version-switch, .crumbs .status").count(), 0, "pronunciation, switcher and version");
  await context.close();
}, SECOND);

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
