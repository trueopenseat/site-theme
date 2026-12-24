#!/usr/bin/env bash
# Builds a sample into a temporary directory and checks its structure.
# Usage: checks/site.sh [--sample <sample>] <path-to-zola> [<output-directory>]
# <sample> is sample (the default) or samples/second.
set -euo pipefail

usage="usage: checks/site.sh [--sample <sample>] <path-to-zola> [<output-directory>]"
sample="sample"
if [ "${1:-}" = "--sample" ]; then
  sample="${2:?$usage}"
  sample="${sample%/}"
  shift 2
fi
case "$sample" in
  sample | samples/second) ;;
  *) echo "$usage; there are no checks for $sample" >&2; exit 2 ;;
esac
zola="${1:?$usage}"
root="$(cd "$(dirname "$0")/.." && pwd)"
check_root="https://docs.example.test/"
if [ -n "${2:-}" ]; then
  out="$2"
  mkdir -p "$out"
else
  out="$(mktemp -d)"
  trap 'rm -rf "$out"' EXIT
fi

"$zola" --root "$root/$sample" build --base-url "${check_root}dev/" --output-dir "$out/public" --force >/dev/null
site="$out/public"
failures=0

fail() {
  echo "FAIL: $1"
  failures=$((failures + 1))
}

exists() { [ -f "$site/$1" ] || fail "$1 was not built"; }
contains() { grep -qF -- "$2" "$site/$1" || fail "$1 does not contain: $2"; }
lacks() { ! grep -qF -- "$2" "$site/$1" || fail "$1 contains: $2"; }

exists index.html
exists 404.html
exists start/install/index.html
exists tokens.css
exists theme.css
exists theme-init.js
contains start/install/index.html "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self'; img-src 'self' data:; object-src 'none'; base-uri 'self'; form-action 'self'"
contains start/install/index.html 'aria-current="page"'
contains start/install/index.html 'data-pagefind-body'
contains start/install/index.html 'class="anchor"'
contains start/install/index.html '<summary class="btn">Products</summary>'

# What only the first sample has: every feature, and the theme's own accent.
check_sample() {
  exists old-install/index.html
  contains old-install/index.html 'Content-Security-Policy'
  contains start/install/index.html 'class="wordmark-ipa" role="img" aria-label="pronounced open seat"'
  # Tera writes "/" and "'" in text as HTML entities.
  contains start/install/index.html "&#x2F;əu.pən&#x27;si:t&#x2F;"
  contains start/install/index.html 'Edit this page'
  contains start/generated/index.html 'is generated from'
  lacks start/generated/index.html 'Edit this page'
  lacks start/install/index.html 'accent.css'
}

# What only the second sample has: its own accent, no pronunciation, no build data.
check_second() {
  exists accent.css
  node "$root/checks/contrast.mjs" --config "$root/$sample/config.toml" --write-accent "$out/accent.css" >/dev/null ||
    fail "the accent of $sample fails its contrast"
  cmp -s "$out/accent.css" "$root/$sample/static/accent.css" ||
    fail "$sample/static/accent.css is not what contrast.mjs --write-accent writes"
  for page in index.html 404.html start/index.html start/install/index.html; do
    contains "$page" "<link rel=\"stylesheet\" href=\"${check_root}dev/accent.css\">"
    contains "$page" '<span class="wordmark-name">Registry</span>'
    contains "$page" '<span class="product">Registry docs</span>'
    lacks "$page" 'wordmark-ipa'
    lacks "$page" 'hero-ipa'
    lacks "$page" 'version-switch'
  done
}

if [ "$sample" = "sample" ]; then check_sample; else check_second; fi

# Every page has one main and a CSP.
for f in $(cd "$site" && find . -name '*.html' ! -path './pagefind/*'); do
  [ "$(grep -c '<main' "$site/$f")" -le 1 ] || fail "$f has more than one main"
  grep -qF 'Content-Security-Policy' "$site/$f" || fail "$f has no Content-Security-Policy"
done

# No inline script and no inline style in any page the theme renders.
if grep -rlE '<script>|<script [^>]*>[^<]' "$site" --include='*.html'; then
  fail "an inline script"
fi
if grep -rlE ' style="|<style' "$site" --include='*.html'; then
  fail "an inline style"
fi
# No inline event handler: the policy blocks it.
if grep -rnE '\son[a-z]+="' "$site" --include='*.html'; then
  fail "an inline event handler"
fi

# Nothing from another origin: src, srcset, link href, url() and @import.
if grep -rnE '(src|srcset)="https?://|<link[^>]+href="https?://|url\(["'"'"']?https?://|@import' \
    "$site" --include='*.html' --include='*.css' | grep -vE "(src|srcset)=\"${check_root}|<link[^>]+href=\"${check_root}"; then
  fail "a page loads a resource from another origin"
fi

if [ "$failures" -gt 0 ]; then
  echo "$failures check(s) failed"
  exit 1
fi
echo "All checks passed"
