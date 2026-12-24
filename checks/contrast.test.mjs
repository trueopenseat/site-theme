import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, writeFileSync, mkdtempSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { ratio, readTokens } from "./contrast.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(join(root, p), "utf8");
const run = (...a) => spawnSync("node", [join(root, "checks/contrast.mjs"), ...a], { encoding: "utf8" });

test("the ratios are those of the design", () => {
  const t = readTokens(read("static/tokens.css"));
  assert.equal(ratio(t.light.get("accent"), t.light.get("warn-bg")).toFixed(2), "5.08");
  assert.equal(ratio(t.dark.get("accent"), t.dark.get("bg")).toFixed(2), "9.72");
  assert.equal(ratio(t.light.get("fg"), t.light.get("surface")).toFixed(2), "17.21");
  assert.equal(ratio(t.light.get("line-strong"), t.light.get("bg")).toFixed(2), "3.81");
  assert.equal(ratio(t.dark.get("on-accent"), t.dark.get("accent")).toFixed(2), "9.42");
});

test("the state tokens have the ratios of the design", () => {
  const t = readTokens(read("static/tokens.css"));
  const want = {
    ok: ["6.78", "8.84"],
    busy: ["6.51", "9.42"],
    bad: ["5.76", "6.89"],
    off: ["7.09", "7.02"],
  };
  for (const [name, [light, dark]] of Object.entries(want)) {
    assert.equal(ratio(t.light.get(`state-${name}-fg`), t.light.get(`state-${name}-bg`)).toFixed(2), light, `${name} light`);
    assert.equal(ratio(t.dark.get(`state-${name}-fg`), t.dark.get(`state-${name}-bg`)).toFixed(2), dark, `${name} dark`);
  }
});

test("every pair of the theme passes", () => {
  const r = run();
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /lowest text pair: 5\.08/);
});

test("a weak accent is refused with the pair it fails", () => {
  const r = run("--config", join(root, "checks/fixtures/weak-accent.toml"));
  assert.equal(r.status, 1);
  assert.match(r.stderr, /accent\/bg light: \d\.\d\d is under 4\.5/);
});

test("the tokens are the main website's", () => {
  const r = run("--main-website", join(root, "checks/fixtures/main-website-style.scss"));
  assert.equal(r.status, 0, r.stderr);
});

test("a changed main website colour is found", () => {
  const dir = mkdtempSync(join(tmpdir(), "mw-"));
  const f = join(dir, "style.scss");
  writeFileSync(f, read("checks/fixtures/main-website-style.scss").replace("--accent: #0b6e4f", "--accent: #0b6e50"));
  const r = run("--main-website", f);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /--accent/);
  assert.match(r.stderr, /accent is/);
});

test("--write-accent writes the product's accent file", () => {
  const dir = mkdtempSync(join(tmpdir(), "acc-"));
  const cfg = join(dir, "config.toml");
  writeFileSync(cfg, 'accent_light = "#0a5a8a"\naccent_dark = "#7ec3f0"\n');
  const out = join(dir, "accent.css");
  const r = run("--config", cfg, "--write-accent", out);
  assert.equal(r.status, 0, r.stderr);
  const css = readFileSync(out, "utf8");
  assert.match(css, /--os-accent:#0a5a8a/);
  assert.match(css, /data-theme="dark"\]\{--os-accent:#7ec3f0/);
});

test("the second sample's weak accent is refused and not written", () => {
  const out = join(mkdtempSync(join(tmpdir(), "weak-")), "accent.css");
  const r = run("--config", join(root, "checks/fixtures/second-weak.toml"), "--write-accent", out);
  assert.equal(r.status, 1);
  // Only the dark accent is weak.
  assert.match(r.stderr, /accent\/bg dark: \d\.\d\d is under 4\.5/);
  assert.match(r.stderr, /accent\/surface dark/);
  assert.match(r.stderr, /on-accent\/accent dark/);
  assert.doesNotMatch(r.stderr, / light: /);
  assert.ok(!existsSync(out), "a refused accent was written");
});

test("the second sample's accent passes", () => {
  const r = run("--config", join(root, "samples/second/config.toml"));
  assert.equal(r.status, 0, r.stderr);
});
