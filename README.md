# site-theme

A documentation theme for [Zola](https://www.getzola.org/) 0.22, made for the
True Open Seat products. Apache-2.0, by `trueseat`.

- Light and dark, from the system or by a button.
- System fonts only. No third-party request from any page.
- Search over [Pagefind](https://pagefind.app/); a version switcher; callouts, tabs
  and code blocks with a copy button.
- Every page reads without scripts.

## Using it

A product adds the theme as a git submodule at a release tag, `themes/site-theme` in its Zola site, and
sets `theme = "site-theme"` and its own keys under `[extra]`: its name, label, links, and an optional
accent.

[CONTRACT.md](CONTRACT.md) lists everything a product may rely on: the tokens, the configuration and front
matter keys, `data/build.toml`, the shortcodes, the blocks a product may override, and what the scripts
keep and fetch. It also says which change makes a major, a minor or a patch release. `sample/` is a
complete example; `samples/second/` is a smaller one, with its own accent, no pronunciation and no build
data.

An application that is not a Zola site may copy `static/tokens.css` from a release; its state and
application tokens are made for that.

## Checks

The checks need Node 22. The browser checks need Playwright 1.63 and its Chromium.

```bash
node --test checks/*.test.mjs           # the contrast tests, and CONTRACT.md against the files
node checks/contrast.mjs                # every colour pair of the tokens
node checks/contrast.mjs --main-website <style.scss>   # the tokens against the main website's
checks/site.sh <path to zola>           # builds sample/ and checks its structure
checks/site.sh --sample samples/second <path to zola>   # the same for the second sample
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

For the second sample, build and index `samples/second` in the same way, and pass
`--sample samples/second` to `behaviour.mjs` and `--dir samples/second/public` to `a11y.mjs`; the pages are
in `.github/workflows/ci.yml`.

`a11y.mjs` tries each page at 320, 375 and 1280 px, in both schemes, with scripts on and off. A
product's site calls the same script with its own `--dir`, `--mount` and `--pages`.

`checks/contrast.mjs --config <config.toml> --write-accent <file>` checks a
product's `accent_light` and `accent_dark` and writes its `accent.css`. An accent that fails is not written.

## Licence

Apache-2.0. See `LICENSE` and `NOTICE`.
