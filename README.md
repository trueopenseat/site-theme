# site-theme

A documentation theme for [Zola](https://www.getzola.org/) 0.22, made for the
True Open Seat products. Apache-2.0, by `trueseat`.

- Light and dark, from the system or by a button.
- System fonts only. No third-party request from any page.
- Search over [Pagefind](https://pagefind.app/); a version switcher; callouts, tabs
  and code blocks with a copy button.
- Every page reads without scripts.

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
