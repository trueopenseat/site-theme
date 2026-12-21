# Changelog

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
