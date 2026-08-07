# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

A minimal Manifest V3 browser extension that blurs the linux.do sticky topic title (shown near the top-left while scrolling a topic page) until hover. Intentionally has no build step, no dependencies, no background worker, no popup, no options page, and no storage permission — just a content script and stylesheet injected on `linux.do`.

## Development Workflow

There is no build, lint, or test tooling. Development is entirely manual:

1. Load the repo folder as an unpacked extension (`chrome://extensions/` or `edge://extensions/`, Developer mode → Load unpacked).
2. After editing, click the extension's reload button on the extensions page, then refresh the linux.do tab.
3. Verify on a topic page (`https://linux.do/t/...`): scroll until the sticky title appears, confirm it is blurred by default and clears on hover. Also confirm that topic list titles, search results, notifications, and the main topic heading are NOT blurred.

## Architecture

Three files matter:

- `manifest.json` — MV3 manifest; injects `src/content.css` + `src/content.js` on `linux.do` at `document_idle`. Includes `browser_specific_settings.gecko` for Firefox (109+) support; Chrome ignores this key with a harmless warning.
- `src/content.js` — detection logic. Finds sticky-title candidates via a selector list, then filters with heuristics: page path is `/t/...`, element is visible, positioned near top-left (`TOP_LIMIT = 90`, `LEFT_LIMIT = 420`), inside a header/sticky container, and contains a `/t/` topic link. Matched link text is wrapped in a `<span class="linuxdo-title-privacy-blur-text">` which receives the `linuxdo-title-privacy-blur-target` class and a `--linuxdo-title-privacy-color` custom property (captured from computed style, used by the CSS for text-shadow/fill color). Re-runs (rAF-throttled via `scheduleUpdate`) on scroll, resize, popstate, DOM mutations, and a 500ms URL-change poll — necessary because linux.do (Discourse) is an SPA. Targets that no longer qualify are un-classed and unused wrappers unwrapped, so the effect cleanly disappears when navigating away.
- `src/content.css` — the visual effect: `blur(2.8px)` + reduced opacity + colored text-shadow + horizontal `mask-image` feathering; cleared on `:hover`/`:focus`/`:focus-within`.

If linux.do changes its DOM and detection breaks, inspect the sticky title in DevTools and adjust `candidateSelector` or the position limits in `src/content.js`.

## Conventions

- Keep the extension minimal: do not add permissions, background workers, storage, or external dependencies without explicit need.
- All injected class names and CSS custom properties are prefixed `linuxdo-title-privacy-` to avoid colliding with site styles.
