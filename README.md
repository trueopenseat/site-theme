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

`checks/contrast.mjs --config <config.toml> --write-accent <file>` checks a
product's `accent_light` and `accent_dark` and writes its `accent.css`.

## Licence

Apache-2.0. See `LICENSE` and `NOTICE`.
