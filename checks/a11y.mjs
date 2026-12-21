// Accessibility and structure checks of a built site, in a real browser.
//   NODE_PATH="$(npm root -g)" node checks/a11y.mjs --root <check root> --dir <built site> --pages <p1,p2,...>
//     [--mount dev/] [--versions <versions.json>]
// Each page is tried at 320, 375 and 1280 px, in the light and the dark scheme, with scripts on and off.
// Prints FAIL <page> <width> <scheme> <scripts> <check>: <detail> and exits 1 on any failure.
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { CHECK_ROOT, open } from "./serve.mjs";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const here = dirname(fileURLToPath(import.meta.url));

const args = process.argv.slice(2);
const arg = (name, fallback) => {
  const i = args.indexOf(name);
  return i < 0 ? fallback : args[i + 1];
};
const root = arg("--root", CHECK_ROOT);
const dir = resolve(arg("--dir", join(here, "../sample/public")));
const mount = arg("--mount", "dev/");
const versions = resolve(arg("--versions", join(here, "fixtures/versions.json")));
const pages = (arg("--pages", "") || "").split(",").filter(Boolean);
if (!pages.length) {
  console.error("usage: node checks/a11y.mjs --root <url> --dir <dir> --pages <p1,p2,...>");
  process.exit(2);
}

const WIDTHS = [320, 375, 1280];
const SCHEMES = ["light", "dark"];
const BUDGET = 100 * 1024;
let failures = 0;

// Runs in the page. Returns a list of [check, detail].
function inPage({ scripts, width }) {
  const out = [];
  const bad = (check, detail) => out.push([check, detail]);
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    const s = getComputedStyle(el);
    return s.display !== "none" && s.visibility !== "hidden" && (r.width > 0 || r.height > 0 || s.position === "absolute");
  };
  const describe = (el) => el.tagName.toLowerCase() + (el.id ? "#" + el.id : "") + (el.className && typeof el.className === "string" ? "." + el.className.split(" ")[0] : "");

  if (document.documentElement.scrollWidth > innerWidth) bad("overflow", `horizontal overflow: scrollWidth ${document.documentElement.scrollWidth} > ${innerWidth}`);

  const mains = document.querySelectorAll("main");
  if (mains.length !== 1) bad("main", `${mains.length} main elements`);

  document.querySelectorAll("nav").forEach((n) => {
    if (!n.getAttribute("aria-label") && !n.getAttribute("aria-labelledby")) bad("nav", `${describe(n)} has no name`);
  });
  document.querySelectorAll("img").forEach((i) => {
    if (!i.hasAttribute("alt")) bad("img", `${i.getAttribute("src")} has no alt`);
  });

  const nameOf = (el) => {
    const label = el.getAttribute("aria-label");
    if (label && label.trim()) return label.trim();
    const by = el.getAttribute("aria-labelledby");
    if (by) {
      const t = by.split(/\s+/).map((id) => (document.getElementById(id) || {}).textContent || "").join(" ").trim();
      if (t) return t;
    }
    if (el.labels && el.labels.length) {
      const t = Array.from(el.labels).map((l) => l.textContent).join(" ").trim();
      if (t) return t;
    }
    let t = (el.textContent || "").trim();
    if (!t) t = Array.from(el.querySelectorAll("img[alt]")).map((i) => i.alt).join(" ").trim();
    if (!t && el.title) t = el.title.trim();
    return t;
  };
  document.querySelectorAll("button, input:not([type=hidden]), select, textarea, a[href], summary").forEach((el) => {
    if (!visible(el) && !el.closest(".visually-hidden") && getComputedStyle(el).display === "none") return;
    if (!nameOf(el)) bad("name", `${describe(el)} has no accessible name`);
  });

  if (!scripts) {
    // Review Focus 5: every page reads without scripts.
    const sidebar = document.getElementById("sidebar");
    if (!sidebar || !visible(sidebar)) bad("scripts-off", "the sidebar is not shown");
    for (const sel of [".menu-toggle", "#theme-toggle", ".search", "#q", ".copy", "#version", ".version-go", ".tablist"]) {
      document.querySelectorAll(sel).forEach((el) => {
        if (visible(el)) bad("scripts-off", `${sel} is shown without scripts`);
      });
    }
    if (document.querySelector(".version-switch")) {
      const all = Array.from(document.querySelectorAll("a")).find((a) => a.textContent.trim() === "All versions");
      if (!all || !visible(all)) bad("scripts-off", 'the "All versions" link is missing');
    }
    document.querySelectorAll(".tab-panel").forEach((p) => {
      const h = p.querySelector("h3");
      if (!visible(p) || !h || !visible(h)) bad("scripts-off", "a tab panel or its label is hidden");
    });
  }
  return out;
}

async function focusRing(page) {
  const problems = [];
  const accent = await page.evaluate(() => {
    const d = document.createElement("i");
    d.style.color = "var(--os-focus)";
    document.body.appendChild(d);
    const c = getComputedStyle(d).color;
    d.remove();
    return c;
  });
  await page.evaluate(() => { document.activeElement && document.activeElement.blur(); window.scrollTo(0, 0); });
  const seen = new Set();
  for (let i = 0; i < 250; i++) {
    await page.keyboard.press("Tab");
    const info = await page.evaluate(() => {
      const el = document.activeElement;
      if (!el || el === document.body) return null;
      const s = getComputedStyle(el);
      const key = el.tagName + "|" + (el.id || "") + "|" + (el.getAttribute("href") || "") + "|" + (el.textContent || "").trim().slice(0, 30) + "|" + Array.from(el.parentNode.children).indexOf(el);
      return { key, name: el.tagName.toLowerCase() + (el.id ? "#" + el.id : "") + " " + (el.textContent || "").replace(/\s+/g, " ").trim().slice(0, 24), w: parseFloat(s.outlineWidth), style: s.outlineStyle, color: s.outlineColor };
    });
    if (!info || seen.has(info.key)) break;
    seen.add(info.key);
    if (info.style === "none" || !(info.w >= 3) || info.color !== accent) problems.push(`${info.name.trim()}: outline ${info.w}px ${info.style} ${info.color}, wanted 3px in ${accent}`);
  }
  return problems;
}

const browser = await chromium.launch();
let runs = 0;
for (const pagePath of pages) {
  for (const width of WIDTHS) {
    for (const scheme of SCHEMES) {
      for (const scripts of [true, false]) {
        const label = `${pagePath} ${width} ${scheme} ${scripts ? "scripts-on" : "scripts-off"}`;
        const fail = (check, detail) => { failures++; console.log(`FAIL ${label} ${check}: ${detail}`); };
        runs++;
        const { page, context, outside, failed } = await open(browser, { root, dir, mount, files: { "versions.json": versions }, scripts, scheme, width });
        let size = 0;
        const pending = [];
        page.on("response", (r) => {
          if (r.url().startsWith(root)) pending.push(r.body().then((b) => { size += gzipSync(b).length; }).catch(() => {}));
        });
        const cspProblems = [];
        page.on("console", (m) => { if (/Content Security Policy|Refused to/i.test(m.text())) cspProblems.push(m.text()); });
        await page.addInitScript(() => {
          window.__csp = [];
          document.addEventListener("securitypolicyviolation", (e) => window.__csp.push(e.violatedDirective + " " + e.blockedURI));
        });
        try {
          await page.goto(`${root}${pagePath}`, { waitUntil: "load" });
          if (scripts) await page.waitForTimeout(150);
          await Promise.all(pending);
          for (const [check, detail] of await page.evaluate(inPage, { scripts, width })) fail(check, detail);
          if (scripts) cspProblems.push(...(await page.evaluate(() => window.__csp || [])));
          if (cspProblems.length) fail("csp", `policy violation: ${cspProblems.join("; ")}`);
          for (const p of await focusRing(page)) fail("focus", p);
          if (outside.length) fail("outside", `requests outside the root: ${outside.join(", ")}`);
          if (failed.length) fail("missing", `requests with no file: ${failed.join(", ")}`);
          if (size > BUDGET) fail("size", `${size} bytes compressed before any input, over ${BUDGET}`);
        } catch (e) {
          fail("run", e.message);
        }
        await context.close();
      }
    }
  }
}
await browser.close();
console.log(failures ? `${failures} failure(s) in ${runs} runs` : `a11y: ${runs} runs, no failure`);
process.exit(failures ? 1 : 0);
