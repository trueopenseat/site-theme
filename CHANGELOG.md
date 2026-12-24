# Changelog

## 1.0.0

- `CONTRACT.md` lists what a product may rely on: the tokens, the configuration and front matter keys, `data/build.toml`, the shortcodes, the blocks and what the scripts keep and fetch. From this release, removing or renaming any of them is a major version, a new one a minor, a fix a patch. A test compares it with the theme's files.
- A product that sets only `accent_dark` gets its `accent.css` linked too.
- A second sample product, `samples/second/`, with its own accent; the CI builds and checks both.
- `contrast.mjs --write-accent` no longer writes an accent that fails its contrast.
- No token is added, removed or changed since 0.3.0.

## 0.3.0

- Tokens for an application's layout: the page and card colours (`--os-app-*`), the dark sidebar (`--os-side-*`), a dark log that is the same in both schemes (`--os-log-*`), eight pairs for tiles (`--os-tile-0-*` to `--os-tile-7-*`) and a shadow (`--os-shadow`). Each text pair has a contrast row of at least 4.5, and the border of a field (`--os-app-edge`) one of 3. The other tokens keep their values.

## 0.2.0

- Four state colours for status chips, each a text and a background colour with its own contrast check, light and dark: `--os-state-ok-fg`, `--os-state-ok-bg`, `--os-state-busy-fg`, `--os-state-busy-bg`, `--os-state-bad-fg`, `--os-state-bad-bg`, `--os-state-off-fg` and `--os-state-off-bg`. The other tokens keep their values.

## 0.1.1

- Inline code wraps instead of making the page scroll sideways at 320 px.
- The sidebar and the previous and next links list a section's subsections too (after its pages; Zola gives templates no weight to merge by). A subsection links to its index.
- `footer_links` addresses that are not `http:`, `https:` or `//` are resolved with `get_url`: `@/` paths and site-relative paths work.
- The page footer shows the first 12 characters of the build commit (the whole one in its tooltip), and its parts wrap, so a long commit no longer widens the page at 320 px.

## 0.1.0

First release.

- Tokens of the main website and the docs, light and dark, and a contrast check.
- Page layout, the wordmark with its pronunciation, sidebar, contents, breadcrumbs, previous and next.
- Scheme button, menu, copy buttons, callouts, tabs, named scroll boxes.
- Search over Pagefind, the version switcher, the products menu and the landing page.
- A sample site; structure, behaviour and accessibility checks; the theme's CI.
