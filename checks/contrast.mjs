#!/usr/bin/env node
// Contrast check of the theme's tokens. See README.md.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");

export function ratio(a, b) {
  const lum = (hex) => {
    const h = hex.replace("#", "");
    const c = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
    const l = c.map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2];
  };
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

// The body of the first block whose header matches `header`, braces matched.
function block(css, header) {
  const m = header.exec(css);
  if (!m) return null;
  let i = m.index + m[0].length;
  const start = i;
  let depth = 1;
  while (i < css.length && depth > 0) {
    if (css[i] === "{") depth++;
    else if (css[i] === "}") depth--;
    i++;
  }
  return css.slice(start, i - 1);
}

function declarations(body, prefix) {
  const map = new Map();
  const re = new RegExp(`--${prefix}([a-z0-9-]+)\\s*:\\s*([^;]+);`, "g");
  let m;
  while ((m = re.exec(body))) map.set(m[1], m[2].trim());
  return map;
}

export function readTokens(css) {
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const light = declarations(block(clean, /:root\s*\{/), "os-");
  const dark = declarations(block(clean, /:root:not\(\[data-theme="light"\]\)\s*\{/), "os-");
  const forced = declarations(block(clean, /:root\[data-theme="dark"\]\s*\{/), "os-");
  return { light, dark, forced };
}

function parseToml(text) {
  const pairs = [];
  const flat = {};
  let cur = null;
  for (const raw of text.split("\n")) {
    const line = raw.replace(/(^|\s)#.*$/, "").trim();
    if (!line) continue;
    if (line === "[[pair]]") {
      cur = {};
      pairs.push(cur);
      continue;
    }
    if (line.startsWith("[")) {
      cur = null;
      continue;
    }
    const m = /^([A-Za-z0-9_]+)\s*=\s*(.+)$/.exec(line);
    if (!m) continue;
    const v = m[2].trim().replace(/^"(.*)"$/, "$1");
    (cur || flat)[m[1]] = cur && /^[0-9.]+$/.test(v) ? Number(v) : v;
  }
  return { pairs, flat };
}

const HEX = /^#[0-9a-fA-F]{6}$/;

function checkPairs(tokens, pairs) {
  const failures = [];
  const lines = [];
  for (const p of pairs) {
    const out = [];
    for (const scheme of ["light", "dark"]) {
      const m = tokens[scheme];
      const fg = m.get(p.text) ?? tokens.light.get(p.text);
      const bg = m.get(p.background) ?? tokens.light.get(p.background);
      if (!HEX.test(fg || "") || !HEX.test(bg || "")) {
        failures.push(`${p.text}/${p.background} ${scheme}: not a colour (${fg}, ${bg})`);
        out.push("n/a");
        continue;
      }
      const r = ratio(fg, bg);
      out.push(r.toFixed(2));
      if (r < p.min) failures.push(`${p.text}/${p.background} ${scheme}: ${r.toFixed(2)} is under ${p.min}`);
    }
    lines.push(`${`${p.text}/${p.background}`.padEnd(28)} ${out[0].padStart(6)} ${out[1].padStart(6)}`);
  }
  return { failures, lines };
}

const norm = (s) => s.replace(/\s+/g, " ").trim();

function mainWebsite(css, tokens, scss) {
  const clean = scss.replace(/\/\/.*$/gm, "").replace(/\/\*[\s\S]*?\*\//g, "");
  const light = declarations(block(clean, /:root\s*\{/), "");
  const dark = declarations(block(block(clean, /@media \(prefers-color-scheme: dark\)\s*\{/), /:root\s*\{/), "");
  const map = { text: "fg", bg: "bg", surface: "surface", muted: "muted", line: "line", accent: "accent", "accent-text": "on-accent", "spec-bg": "spec-bg", "spec-fg": "spec-fg", "dev-bg": "dev-bg", "dev-fg": "dev-fg", "released-bg": "released-bg", "released-fg": "released-fg" };
  const diffs = [];
  for (const [theirs, ours] of Object.entries(map)) {
    for (const [scheme, src] of [["light", light], ["dark", dark]]) {
      const a = src.get(theirs);
      const b = tokens[scheme].get(ours);
      if (a === undefined) {
        if (scheme === "light") diffs.push(`--${theirs} is missing in the main website`);
        continue;
      }
      if (a.toLowerCase() !== (b || "").toLowerCase()) diffs.push(`--${theirs} (${scheme}) is ${a} in the main website, but ${ours} is ${b}`);
    }
  }
  const sans = light.get("sans");
  const fonts = { sans: "font", serif: "serif", mono: "mono" };
  for (const [theirs, ours] of Object.entries(fonts)) {
    if (norm(light.get(theirs) || "") !== norm(tokens.light.get(ours) || "")) diffs.push(`--${theirs} is not the same as ${ours}`);
  }
  const ipa = /\.wordmark-ipa[^{]*\{[^}]*font-family:\s*([^;]+);/.exec(clean);
  const expand = (s) => norm(s.replace(/var\(--(os-font|sans)\)/g, sans));
  if (!ipa || expand(ipa[1]) !== expand(tokens.light.get("ipa") || "")) diffs.push(`.wordmark-ipa font-family is not the same as ipa`);
  return diffs;
}

function accentCss(l, d) {
  const set = (c) => `--os-accent:${c};--os-link:${c};--os-focus:${c};`;
  return `/* Written by checks/contrast.mjs --write-accent. */\n:root{${set(l)}}\n@media (prefers-color-scheme: dark){:root:not([data-theme="light"]){${set(d)}}}\n:root[data-theme="dark"]{${set(d)}}\n`;
}

async function main() {
  const args = process.argv.slice(2);
  const opt = (name) => {
    const i = args.indexOf(name);
    return i < 0 ? null : args[i + 1];
  };
  const css = readFileSync(join(root, "static/tokens.css"), "utf8");
  const tokens = readTokens(css);
  const { pairs } = parseToml(readFileSync(join(root, "checks/pairs.toml"), "utf8"));
  let bad = false;

  for (const k of tokens.dark.keys()) {
    if (tokens.dark.get(k) !== tokens.forced.get(k)) {
      console.error(`FAIL the two dark blocks of tokens.css differ at --os-${k}`);
      bad = true;
    }
  }

  const cfg = opt("--config");
  if (cfg) {
    const { flat } = parseToml(readFileSync(cfg, "utf8"));
    for (const [key, scheme] of [["accent_light", "light"], ["accent_dark", "dark"]]) {
      if (flat[key] === undefined) continue;
      if (!HEX.test(flat[key])) {
        console.error(`FAIL ${key} is not a colour like #0b6e4f: ${flat[key]}`);
        process.exit(1);
      }
      for (const t of ["accent", "link", "focus"]) tokens[scheme].set(t, flat[key].toLowerCase());
    }
  }

  const { failures, lines } = checkPairs(tokens, pairs);
  console.log("text/background".padEnd(28) + "  light   dark");
  for (const l of lines) console.log(l);
  const lowest = Math.min(...pairs.filter((p) => p.min === 4.5).flatMap((p) => ["light", "dark"].map((s) => ratio(tokens[s].get(p.text) || tokens.light.get(p.text), tokens[s].get(p.background) || tokens.light.get(p.background)))));
  console.log(`lowest text pair: ${lowest.toFixed(2)}`);
  for (const f of failures) {
    console.error(`FAIL ${f}`);
    bad = true;
  }
  // A refused accent is not written.
  const w = opt("--write-accent");
  if (cfg && w && !bad) writeFileSync(w, accentCss(tokens.light.get("accent"), tokens.dark.get("accent")));

  const mw = opt("--main-website");
  if (mw) {
    const diffs = mainWebsite(css, tokens, readFileSync(mw, "utf8"));
    for (const d of diffs) {
      console.error(`FAIL ${d}`);
      bad = true;
    }
    if (!diffs.length) console.log("the tokens are the main website's");
  }
  process.exit(bad ? 1 : 0);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
