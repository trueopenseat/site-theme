// Serves a built site to Playwright without a network. Every request under `root` is answered
// from a file under `dir`; every other request is aborted and its address recorded.
import { existsSync, statSync, readFileSync } from "node:fs";
import { extname, join, normalize, sep } from "node:path";

// An address under the reserved test domain. Nothing listens there; the routes answer.
export const CHECK_ROOT = "https://docs.example.test/";

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json",
  ".wasm": "application/wasm",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml",
};

function resolveFile(dir, rel) {
  const full = normalize(join(dir, rel));
  if (full !== normalize(dir) && !full.startsWith(normalize(dir) + sep)) return null;
  if (existsSync(full) && statSync(full).isDirectory()) {
    const index = join(full, "index.html");
    return existsSync(index) ? index : null;
  }
  return existsSync(full) ? full : null;
}

// root:   the check root, an https:// address.
// dir:    the directory of the built site. Its files are served under `root + mount`.
// mount:  the path of the site below the root ("dev/" for a build made for <root>dev/).
// files:  extra files below the root, { "versions.json": "/path/to/file" }.
// scripts, scheme, width: the browser context.
export async function open(browser, { root = CHECK_ROOT, dir, mount = "dev/", files = {}, scripts = true, scheme = "light", width = 1280, height = 800, deviceScaleFactor = 1 }) {
  const context = await browser.newContext({
    javaScriptEnabled: scripts,
    colorScheme: scheme,
    viewport: { width, height },
    deviceScaleFactor,
    serviceWorkers: "block",
  });
  const outside = [];
  const failed = [];
  await context.route("**/*", async (route) => {
    const url = route.request().url();
    if (!url.startsWith(root)) {
      if (!url.startsWith("data:")) outside.push(url);
      return route.abort();
    }
    const rel = decodeURIComponent(new URL(url).pathname.slice(new URL(root).pathname.length));
    let file = null;
    if (Object.prototype.hasOwnProperty.call(files, rel)) file = files[rel];
    else if (rel.startsWith(mount)) file = resolveFile(dir, rel.slice(mount.length));
    if (file) {
      return route.fulfill({ status: 200, path: file, contentType: TYPES[extname(file)] || "application/octet-stream" });
    }
    failed.push(url);
    const notFound = join(dir, "404.html");
    if (existsSync(notFound)) {
      return route.fulfill({ status: 404, body: readFileSync(notFound), contentType: TYPES[".html"] });
    }
    return route.fulfill({ status: 404, body: "not found", contentType: TYPES[".txt"] });
  });
  const page = await context.newPage();
  return { page, context, outside, failed };
}
