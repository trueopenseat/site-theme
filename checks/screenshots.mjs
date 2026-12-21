// Takes screenshots of a built site at 320 and 1280 px, in both schemes.
//   NODE_PATH="$(npm root -g)" node checks/screenshots.mjs --root <check root> --dir <built site> --pages <p1,p2> --out <directory>
//     [--mount dev/] [--widths 320,1280] [--scale 1] [--max-height 3900]   (CSS pixels; a taller page is cut)
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { CHECK_ROOT, open } from "./serve.mjs";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const arg = (name, fallback) => { const i = args.indexOf(name); return i < 0 ? fallback : args[i + 1]; };
const root = arg("--root", CHECK_ROOT);
const dir = resolve(arg("--dir", join(here, "../sample/public")));
const mount = arg("--mount", "dev/");
const out = resolve(arg("--out", "shots"));
const pages = arg("--pages", "").split(",").filter(Boolean);
const widths = arg("--widths", "320,1280").split(",").map(Number);
const scale = Number(arg("--scale", "1"));
const maxHeight = Number(arg("--max-height", "0"));
if (!pages.length) { console.error("usage: node checks/screenshots.mjs --root <url> --dir <dir> --pages <p1,p2> --out <dir>"); process.exit(2); }

mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
for (const p of pages) {
  for (const width of widths) {
    for (const scheme of ["light", "dark"]) {
      const s = await open(browser, { root, dir, mount, files: { "versions.json": join(here, "fixtures/versions.json") }, scheme, width, deviceScaleFactor: scale });
      await s.page.goto(`${root}${p}`, { waitUntil: "load" });
      await s.page.waitForTimeout(150);
      const name = `${p.replace(/^[^/]*\//, "").replace(/\/+$/, "").replace(/\//g, "-") || "home"}-${width}-${scheme}.png`;
      const height = await s.page.evaluate(() => document.documentElement.scrollHeight);
      if (maxHeight && height > maxHeight) await s.page.screenshot({ path: join(out, name), clip: { x: 0, y: 0, width, height: maxHeight }, fullPage: true });
      else await s.page.screenshot({ path: join(out, name), fullPage: true });
      await s.context.close();
      console.log(join(out, name));
    }
  }
}
await browser.close();
