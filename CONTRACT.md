# The contract

What a product may rely on in this theme, from version 1.0.0. Anything not named here (a CSS class, an
element id, a macro, a check's output) can change in any release.

`checks/contract.test.mjs` compares the tables with the theme's files, so a name that is added, removed or
renamed in one place only fails the theme's CI.

## Versions of the theme

Releases are tags of the form `vMAJOR.MINOR.PATCH`. A product pins one.

| Change | Release |
| --- | --- |
| A name of this contract is removed or renamed | major |
| A name is added: a token, a key, a shortcode, an argument, a block | minor |
| A fix | patch |

The names are the contract, not the values: a release may change a token's colour, and the changelog then
says so. Every colour pair of `checks/pairs.toml` still passes its contrast.

## What the theme needs

Zola 0.22, and these settings in the product's `config.toml`, outside `[extra]`:

- `theme = "site-theme"`, `title` (the name in the header) and `description`;
- `[markdown.highlighting]` with `style = "class"` and any `theme`: the page's policy refuses inline styles,
  and the syntax colours are tokens.

Search needs Pagefind 1.6 run on the built site, so that `pagefind/pagefind.js` is there.

Every page carries this policy, so a product's override cannot add an inline script, an inline style or a
file of another origin:

```text
default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self'; img-src 'self' data:; object-src 'none'; base-uri 'self'; form-action 'self'
```

## Tokens

`static/tokens.css` holds custom properties and `color-scheme` only, in three blocks: the light values; the
dark values for a system set to dark; and the dark values again for `data-theme="dark"`. A program that is
not a Zola site, such as the OpenSeat dashboard, may copy the whole file from a release.

A text colour passes 4.5:1 on each background that `checks/pairs.toml` pairs it with; an edge of a control
and the focus ring pass 3:1. Other pairs are not checked.

### Documentation tokens

| Token | Use |
| --- | --- |
| `--os-fg` | Text |
| `--os-bg` | Page |
| `--os-surface` | Header, footer, table heads, cards |
| `--os-muted` | Secondary text |
| `--os-line` | Decorative rules; never the only edge of a control |
| `--os-line-strong` | Borders of controls |
| `--os-accent` | Current page, note callouts, buttons |
| `--os-link` | Links; the accent |
| `--os-focus` | Focus ring; the accent |
| `--os-on-accent` | Text on the accent |
| `--os-bad` | Text and edge of warnings and errors |
| `--os-code-bg` | Code blocks |
| `--os-note-bg` | Note and tip callouts |
| `--os-chip` | Current item, inline code |
| `--os-warn-bg` | Warning and danger callouts |
| `--os-spec-fg`, `--os-spec-bg` | Chip of the main website: specified |
| `--os-dev-fg`, `--os-dev-bg` | Chip of the main website: in development; also the version and search matches |
| `--os-released-fg`, `--os-released-bg` | Chip of the main website: released |
| `--os-syn-keyword`, `--os-syn-string`, `--os-syn-comment`, `--os-syn-constant`, `--os-syn-function` | Code, on `--os-code-bg` |

### State tokens

Four pairs for status chips. Show the state's word with the colour, never the colour alone.

| Token | Use |
| --- | --- |
| `--os-state-ok-fg`, `--os-state-ok-bg` | A thing that works |
| `--os-state-busy-fg`, `--os-state-busy-bg` | A thing that is changing or waiting |
| `--os-state-bad-fg`, `--os-state-bad-bg` | A failure |
| `--os-state-off-fg`, `--os-state-off-bg` | Every other state |

### Application tokens

For the layout of an application; the documentation pages do not use them. An application also uses the
accent, state and font tokens.

| Token | Use |
| --- | --- |
| `--os-app-bg` | Page |
| `--os-app-card` | Cards, fields |
| `--os-app-sunk` | Areas set back from the card |
| `--os-app-tint` | Background in the accent's tint |
| `--os-app-ink` | Text, on the page, a card or a sunk area |
| `--os-app-mute` | Secondary text, on the same three |
| `--os-app-line` | Decorative rules |
| `--os-app-line2` | Stronger decorative rules; under 3:1, so not the only edge of a control |
| `--os-app-edge` | Border of a field |
| `--os-side-bg` | Sidebar; dark in both schemes |
| `--os-side-fg`, `--os-side-strong`, `--os-side-mute` | Text on the sidebar: normal, strong, secondary |
| `--os-side-hover`, `--os-side-on` | Layers over the sidebar for the item under the pointer and the current item; colours with transparency |
| `--os-log-bg` | A log; the same dark colours in both schemes |
| `--os-log-fg`, `--os-log-dim`, `--os-log-err` | Text on the log: normal, secondary, errors |
| `--os-log-mark-fg`, `--os-log-mark-bg` | A match in the log |
| `--os-tile-0-fg`, `--os-tile-0-bg` | Tile, first of eight pairs |
| `--os-tile-1-fg`, `--os-tile-1-bg` | Tile, second pair |
| `--os-tile-2-fg`, `--os-tile-2-bg` | Tile, third pair |
| `--os-tile-3-fg`, `--os-tile-3-bg` | Tile, fourth pair |
| `--os-tile-4-fg`, `--os-tile-4-bg` | Tile, fifth pair |
| `--os-tile-5-fg`, `--os-tile-5-bg` | Tile, sixth pair |
| `--os-tile-6-fg`, `--os-tile-6-bg` | Tile, seventh pair |
| `--os-tile-7-fg`, `--os-tile-7-bg` | Tile, eighth pair |
| `--os-shadow` | A card's `box-shadow` |

### Font tokens

System fonts only; the same in both schemes.

| Token | Use |
| --- | --- |
| `--os-font` | Text |
| `--os-serif` | The name, first and second level headings |
| `--os-ipa` | The pronunciation |
| `--os-mono` | Code |

## Configuration

### Keys of [extra]

In the product's `config.toml`. No key is required.

| Key | Type | Default | What it does |
| --- | --- | --- | --- |
| `product` | string | `title` (footer); the root section's title (landing page) | Full name of the product. |
| `product_label` | string | none | Short label after the name in the header and in page titles, such as "Hub docs". |
| `pronunciation` | string | none | How the name is said, in IPA, shown after the name. |
| `pronunciation_label` | string | none | The same in words, for screen readers. Needed with `pronunciation`. |
| `logo` | string | none | Path of an SVG in the product's `static/`, shown before the name. |
| `repository` | string | none | Address of the source: the "Source" button and footer link. |
| `licence` | string | none | Licence name, in the footer. |
| `owner` | string | none | Copyright holder, in the footer. |
| `footer_links` | list of `{ title, url }` | none | Links in the footer. A `url` that starts with `http:`, `https:` or `//` is used as written; any other is resolved with `get_url`: an `@/` path to a content file, or a path in the site such as `/reference/hub-toml/`. |
| `accent_light` | string, `#rrggbb` | the theme's accent | Accent of the light scheme. |
| `accent_dark` | string, `#rrggbb` | the theme's accent | Accent of the dark scheme. |
| `products` | list of `{ name, url }` | none | With two or more, the header gets a "Products" menu. |
| `entry_points` | list of `{ title, path, text }` | none | Cards of the landing page; `path` is like `@/start/install.md`. |

**The accent.** With either accent key, every page links `accent.css`, which the product must have in its
`static/`. This writes it; when a colour pair fails its contrast it exits 1 and writes nothing:

```bash
node checks/contrast.mjs --config <config.toml> --write-accent <product>/static/accent.css
```

The file sets `--os-accent`, `--os-link` and `--os-focus`, light and dark, and nothing else.
`--os-on-accent` stays the theme's: white in the light scheme and near black in the dark one, so the light
accent must be dark and the dark accent light.

### Page front matter

| Key | Type | Default | What it does |
| --- | --- | --- | --- |
| `title` | string | required | Heading and page title. |
| `weight` | number | required | Order in the section. |
| `description` | string | the site's | Description for search engines, and after the link in the section's list. |
| `aliases` | list of paths | none | Old addresses; each gets a page that redirects. |
| `extra.nav_title` | string | `title` | Label in the sidebar and the previous and next links. |
| `extra.source` | string | none | Path of the source file, shown at the end of the page. |
| `extra.source_url` | string | none | Address of the source file. Read only with `source`. |
| `extra.edit_url` | string | none: no link | Address of "Edit this page". |
| `extra.generated` | string | none | A sentence that says from what the page is generated. The page then has a "generated" label and no edit link. |

### Section front matter

The sidebar shows the root section's subsections in order of weight, each with its pages and then its own
subsections, which link to their index.

| Key | Type | Default | What it does |
| --- | --- | --- | --- |
| `title` | string | required | Heading, and label in the sidebar. |
| `weight` | number | required | Order of the section. |
| `sort_by` | string | required: `"weight"` | Puts the pages in order. |
| `insert_anchor_links` | string | none | `"right"` gives each heading its link. |
| `extra.nav_title` | string | `title` | Label in the sidebar and the breadcrumbs. |
| `extra.newest` | list of `{ title, path }` | none | "Newest changes" on the landing page. Read in the root section only; `path` is like `@/project/changelog/_index.md`. |

### Keys of data/build.toml

The file is optional. Without it a page says no version and there is no switcher.

| Key | Type | Default | What it does |
| --- | --- | --- | --- |
| `version` | string | required in the file | `dev`, or a release such as `0.2`. |
| `commit` | string | none | The build's commit, at the end of each page. |
| `date` | string | none | The build's date. No template reads it yet. |
| `site_root` | string | none | Address that holds `versions.json` and the versions. Gives the version switcher, and the "All versions" link to `<site_root>/versions/`, a page the product makes. |

## Shortcodes

| Shortcode | Body | What it does |
| --- | --- | --- |
| `callout` | yes | A note, tip, warning or danger, said in words and shown by an icon. |
| `tabs` | yes | Alternatives, such as two systems. A line `<!-- next tab -->` separates the panels. Without scripts the panels follow one another. |
| `version_note` | no | Says which version the reader is on; on a release, also the newest. Nothing without `data/build.toml`. |

### Shortcode arguments

| Shortcode | Argument | Type | Default | What it is |
| --- | --- | --- | --- | --- |
| `callout` | `kind` | string | required | `note`, `tip`, `warning` or `danger`; any other fails the build. |
| `callout` | `title` | string | the kind's word | Title of the callout. |
| `tabs` | `labels` | string | required | Names of the panels, separated by a vertical bar; one for each panel. |

## Blocks

A product overrides a block with a template of the same name as the theme's, in its own `templates/`:

```html
{% extends "site-theme/templates/base.html" %}
{% block head_extra %}<link rel="icon" href="{{ get_url(path='icon.svg') }}">{% endblock head_extra %}
```

### Blocks a product may override

| Block | Template | Where it is |
| --- | --- | --- |
| `head_extra` | `templates/base.html` | End of the head, on every page but the redirects. Empty. |
| `header_extra` | `templates/base.html` | End of the header's buttons. Empty. |
| `footer_extra` | `templates/base.html` | End of the footer. Empty. |
| `home_hero` | `templates/index.html` | Top of the landing page: the name, the heading and the root section's text. An override must give the page its `h1`. |

### Blocks of the theme's own

The theme's templates use these between themselves. They are named only so that nobody takes them for the
others: they are not part of the contract, and a product must not override them.

| Block |
| --- |
| `title` |
| `description` |
| `layout_class` |
| `content` |
| `toc` |

## Scripts

Every page reads without scripts. With them, a page keeps, sets and fetches the following.

### Browser storage

| Key of `localStorage` | Value |
| --- | --- |
| `os-theme` | The reader's scheme, `light` or `dark`. Absent: the system's. |

### Marks on the html element

Set before the first paint.

| Mark | Meaning |
| --- | --- |
| `data-theme` | `light` or `dark`, when the reader chose one. |
| `class="js"` | Scripts run. |

### Fields of versions.json

The product puts the file at `<site_root>/versions.json`. The switcher opens the same path in the chosen
version, so the product's 404 page must answer for a page that version lacks.

| Field | Type | What it is |
| --- | --- | --- |
| `newest` | string or null | Id of the newest release, for `version_note`. |
| `versions` | list | The versions on the site, in the order of the switcher. |
| `versions[].id` | string | Id, the same as `version` in that version's `data/build.toml`. The version is at `<site_root>/<id>/`. |
| `versions[].title` | string | Name in the switcher; the id without it. |
| `versions[].path` | string | `<id>/`. For the product's own use; the theme goes by the id. |
| `older` | list | Versions that are no longer on the site. May be absent. |
| `older[].id` | string | Name in the switcher. |
| `older[].url` | string | Address it opens. |
