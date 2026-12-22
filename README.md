# site-theme

A documentation theme for [Zola](https://www.getzola.org/) 0.22, made for the
True Open Seat products. Apache-2.0, by `trueseat`.

- Light and dark, from the system or by a button.
- System fonts only. No third-party request from any page.
- Search over [Pagefind](https://pagefind.app/); a version switcher; callouts, tabs
  and code blocks with a copy button.
- Every page reads without scripts.

## What a product supplies

In the product's `config.toml` (`theme = "site-theme"`), under `[extra]`:

| Key | What it is |
| --- | --- |
| `product` | Full name of the product, used in the footer and as the landing page's heading. |
| `product_label` | Short label after the name in the header and the page titles, such as "Hub docs". |
| `pronunciation` | How the name is said, in IPA, shown after the name. Optional. |
| `pronunciation_label` | The same in words, for screen readers (`aria-label`). Needed with `pronunciation`. |
| `logo` | Path of an SVG in the product's `static/`, shown before the name. Optional. |
| `repository` | Address of the source; gives the "Source" button and footer link. |
| `licence` | Licence name, shown in the footer. |
| `owner` | Copyright holder, shown in the footer. |
| `footer_links` | List of `{ title, url }` shown in the footer. A `url` that starts with `http:`, `https:` or `//` is used as written; any other is resolved with `get_url`, so it may be an `@/` path to a content file (`@/project/changelog/_index.md`) or a site-relative path (`/reference/hub-toml/`). |
| `accent_light`, `accent_dark` | Product accent colours, written as `accent.css` by `contrast.mjs --write-accent`. Each must pass the contrast check. |
| `products` | List of `{ name, url }`. With two or more, the header gets a "Products" menu. |
| `entry_points` | List of `{ title, path, text }`: the cards of the landing page; `path` is like `@/start/install.md`. |

**Page front matter:** `title`, `weight`, `aliases`, `description`; under `[extra]`: `nav_title` (sidebar label),
`source` (repository path), `source_url`, `edit_url` (absent: no edit link), `generated` (a sentence; the page gets
a "generated" label and no edit link).

**Section front matter:** `title`, `weight`, `sort_by = "weight"`, `insert_anchor_links = "right"`;
`[extra] nav_title`. The root section may have `[extra] newest`, a list of `{ title, path }` for the landing page.

**`data/build.toml`** (optional): `version` (`dev` or a release), `commit`, `date`, `site_root` (the address that
holds `versions.json` and the versions; enables the version switcher and the "All versions" link).

**Shortcodes:** `callout(kind, title?)` with a body (`kind` is `note`, `tip`, `warning` or `danger`);
`tabs(labels)` with a body whose panels are separated by a line `<!-- next tab -->`, labels separated by `|`;
`version_note()`.

**Blocks a product may override, and nothing else:** `head_extra`, `header_extra`, `home_hero`, `footer_extra`.

## State tokens

Status chips take four pairs of colours, each a text and a background colour: `--os-state-ok-fg` and
`--os-state-ok-bg`, then `busy`, `bad` and `off` in the same way. `ok` is for a thing that works, `busy`
for a thing that is changing or waiting, `bad` for a failure, and `off` for every other state. Each pair
passes 4.5:1, light and dark. Show the state's word with the colour, never the colour alone.

## Application tokens

An application's layout (the OpenSeat dashboard) takes its own tokens, in the same three blocks: page,
card, sunk and tint colours, ink, muted ink and lines (`--os-app-*`; `--os-app-edge` is the border of a
field, at 3:1); a dark sidebar (`--os-side-*`); a log that is dark in both schemes (`--os-log-*`); eight
pairs for tiles (`--os-tile-0-bg` and `-fg` to `--os-tile-7-*`) and a shadow (`--os-shadow`). Text pairs
pass 4.5:1.

## Checks

The checks need Node 22. The browser checks need Playwright 1.63 and its Chromium.

```bash
node --test checks/*.test.mjs           # the contrast tests
node checks/contrast.mjs                # every colour pair of the tokens
node checks/contrast.mjs --main-website <style.scss>   # the tokens against the main website's
checks/site.sh <path to zola>           # builds sample/ and checks its structure
```

The browser checks run on a built sample, with Pagefind's index in it. The sample is built for
the reserved test address in `checks/serve.mjs`; nothing listens there, the checks answer every
request from the files:

```bash
zola --root sample build --base-url https://docs.example.test/dev/ --output-dir "$PWD/sample/public" --force
pagefind --site sample/public
export NODE_PATH="$(npm root -g)"          # Playwright 1.63 is installed globally
ZOLA="$(command -v zola)" node checks/behaviour.mjs
node checks/a11y.mjs --root https://docs.example.test/ --dir sample/public \
  --pages dev/,dev/start/install/,dev/start/long/,dev/start/generated/,dev/start/systems/,dev/reference/hub-toml/,dev/404.html
node checks/screenshots.mjs --root https://docs.example.test/ --dir sample/public \
  --pages dev/start/install/ --out shots
```

`a11y.mjs` tries each page at 320, 375 and 1280 px, in both schemes, with scripts on and off. A
product's site calls the same script with its own `--dir`, `--mount` and `--pages`.

`checks/contrast.mjs --config <config.toml> --write-accent <file>` checks a
product's `accent_light` and `accent_dark` and writes its `accent.css`.

## Licence

Apache-2.0. See `LICENSE` and `NOTICE`.
