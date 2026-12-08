# PageTabs

The row of page links (Standings, Segments, Events) with a heavy underline on the selected page.

**Markup:** `nav.tabs > a.t-tab` per page; the selected one has `aria-current="page"`.

**Tokens:** `ink-faint` (not selected), `ink-strong` (selected and hover), `border-tab` (underline), `border-track` + `line-track` (gray track), `space-20` / `space-28` gap, `t-tab` / `t-tab-wide`.

- Add a page by adding one entry to the `pages` list in `site/app.js`; the tabs follow.
- Tabs scroll sideways on narrow screens instead of wrapping.
