// CONTRACT.md against the theme's files: each table names what the theme has, and nothing else.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { readTokens } from "./contrast.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(join(root, p), "utf8");
const files = (dir) =>
  readdirSync(join(root, dir), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(`${dir}/${e.name}`) : [`${dir}/${e.name}`]));
const templates = files("templates").filter((f) => f.endsWith(".html"));
const sorted = (list) => [...new Set(list)].sort();
const all = (text, re) => [...text.matchAll(re)].map((m) => m[1]);
// Templates without their comments.
const source = (f) => read(f).replace(/\{#[\s\S]*?#\}/g, "");

// The rows of every table under the heading `title` (to the next heading of any level), as lists of
// cells. The first row and the line under it are the table's head.
function table(title) {
  assert.ok(existsSync(join(root, "CONTRACT.md")), "there is no CONTRACT.md");
  const lines = read("CONTRACT.md").split("\n");
  const start = lines.findIndex((l) => /^#+ /.test(l) && l.replace(/^#+ /, "").trim() === title);
  assert.ok(start >= 0, `CONTRACT.md has no heading "${title}"`);
  const rest = lines.slice(start + 1);
  const end = rest.findIndex((l) => /^#+ /.test(l));
  const rows = (end < 0 ? rest : rest.slice(0, end)).filter((l) => l.startsWith("|"));
  assert.ok(rows.length > 2, `"${title}" has no table`);
  return rows.slice(2).map((l) => l.replace(/^\||\|\s*$/g, "").split(/(?<!\\)\|/).map((c) => c.trim()));
}
// Every code span of a row's first cell is a name.
const names = (title) => {
  const list = table(title).flatMap((r) => all(r[0], /`([^`]+)`/g));
  assert.equal(list.length, new Set(list).size, `"${title}" names something twice`);
  return sorted(list);
};

// The keys a template reads below one of `objects`, such as page.extra.
const keys = (list, objects) => sorted(list.flatMap((f) => all(source(f), new RegExp(`(?<![\\w/])(?:${objects})\\.([a-z_]+)`, "g"))));

test("the contract names every token of tokens.css and no other", () => {
  const { light, dark } = readTokens(read("static/tokens.css"));
  const tokens = sorted([...light.keys(), ...dark.keys()].map((k) => `--os-${k}`));
  assert.deepEqual(sorted(["Documentation tokens", "State tokens", "Application tokens", "Font tokens"].flatMap(names)), tokens);
});

test("the contract names every block of the templates and no other", () => {
  assert.deepEqual(names("Blocks a product may override"), ["footer_extra", "head_extra", "header_extra", "home_hero"]);
  const blocks = sorted(templates.flatMap((f) => all(source(f), /\{%-?\s*block\s+([a-z_]+)/g)));
  assert.deepEqual(sorted([...names("Blocks a product may override"), ...names("Blocks of the theme's own")]), blocks);
  // The table says which template defines the block.
  for (const [name, file] of table("Blocks a product may override")) {
    const f = file.replaceAll("`", "");
    assert.match(source(f), new RegExp(`block ${name.replaceAll("`", "")} `), `${name} is not in ${f}`);
  }
});

// The names a shortcode's template uses and does not set itself: its arguments, and Zola's body and nth.
function argumentsOf(file) {
  const code = all(source(file), /\{[{%]-?([\s\S]*?)-?[%}]\}/g).map((c) => c.replace(/"[^"]*"|'[^']*'/g, '""'));
  const own = new Set(["body", "nth", "loop"]);
  for (const c of code) {
    const m = /^\s*(?:set|set_global|for)\s+([a-z_]+)/.exec(c);
    if (m) own.add(m[1]);
  }
  const words = new Set("set set_global for in if elif else endif endfor and or not is true false".split(" "));
  const used = code.flatMap((c) => all(c.replace(/\|\s*[a-z_]+/g, "|"), /(?<![.\w])([a-z_]+)\b(?!\s*(?:\(|=(?!=)))/g));
  return sorted(used.filter((w) => !own.has(w) && !words.has(w)));
}

test("the contract names every shortcode and its arguments", () => {
  const shortcodes = templates.filter((f) => f.startsWith("templates/shortcodes/"));
  assert.deepEqual(names("Shortcodes"), sorted(shortcodes.map((f) => basename(f, ".html"))));
  const rows = table("Shortcode arguments");
  for (const f of shortcodes) {
    const name = basename(f, ".html");
    const documented = rows.filter((r) => r[0] === `\`${name}\``).map((r) => r[1].replaceAll("`", ""));
    assert.deepEqual(sorted(documented), argumentsOf(f), `the arguments of ${name}`);
    const body = table("Shortcodes").find((r) => r[0] === `\`${name}\``)[1];
    assert.equal(body === "yes", /\bbody\b/.test(source(f)), `the body of ${name}`);
  }
  for (const r of rows) assert.ok(names("Shortcodes").includes(r[0].replaceAll("`", "")), `${r[0]} is not a shortcode`);
});

test("the contract names every config.extra key a template reads", () => {
  assert.deepEqual(names("Keys of [extra]"), keys(templates, "config\\.extra"));
  for (const [name, type, def] of table("Keys of [extra]")) assert.ok(type && def, `${name} has no type or no default`);
});

test("the contract names every front matter key a template reads from [extra]", () => {
  // In the navigation, s, p, prev and next are sections and pages: they read nav_title and generated.
  const extra = (title) => names(title).filter((n) => n.startsWith("extra.")).map((n) => n.slice(6));
  const page = keys(templates, "page\\.extra");
  const section = keys(templates, "section\\.extra");
  const both = keys(templates, "(?:s|p|prev|next)\\.extra");
  assert.deepEqual(extra("Page front matter"), sorted([...page, ...both]));
  assert.deepEqual(extra("Section front matter"), sorted([...section, "nav_title"]));
  assert.ok(both.includes("nav_title"));
});

test("the contract names every key of data/build.toml a template reads", () => {
  const read = keys(templates, "build");
  const documented = names("Keys of data/build.toml");
  for (const k of read) assert.ok(documented.includes(k), `${k} is not in the contract`);
  // A key that no template reads says so.
  for (const [name, , , what] of table("Keys of data/build.toml")) {
    if (!read.includes(name.replaceAll("`", ""))) assert.match(what, /No template reads it/, name);
  }
});

test("the contract names what the scripts keep, set and fetch", () => {
  const code = ["static/theme-init.js", "static/theme.js"].map(read).join("\n");
  assert.deepEqual(names("Browser storage"), sorted(all(code, /localStorage\.\w+\("([^"]+)"/g)));
  assert.deepEqual(names("Marks on the html element"), sorted([...all(code, /root\.\w+Attribute\("([^"]+)"/g), ...all(code, /root\.classList\.add\("([^"]+)"/g).map((c) => `class="${c}"`)]));
  const fields = all(code, /\b(?:data|v)\.([a-z]+)\b/g);
  const documented = sorted(names("Fields of versions.json").map((n) => n.replace(/^.*\./, "").replace("[]", "")));
  for (const f of fields) assert.ok(documented.includes(f), `${f} is not in the contract`);
});
