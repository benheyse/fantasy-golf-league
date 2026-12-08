# PageTabs

The row of page links (Standings, Segments, Events), directly under the top bar and above the season title, with a black underline on the selected page.

**Markup:** `header > .inner.page-nav > nav.tabs > a.t-tab` per page; the selected one has `aria-current="page"`.

**Tokens:** `ink-faint` (not selected), `ink-strong` (selected and hover), `border-track` (underline), `border-hairline` + `line` (rule under the row), `space-5`/`space-7`/`space-14` (tab padding; `space-10` sides on wider screens), `space-4` (above), `t-tab` / `t-tab-wide`.

- Lives inside the sticky `header` with the TopBar, so the tabs stay visible while scrolling.
- Add a page by adding one entry to the `pages` list in `site/app.js`; the tabs follow.
- Tabs scroll sideways on narrow screens instead of wrapping.
- The same look is used for tabs inside the TeamPanel, where each tab is a `button[role=tab]` and the selected one has `aria-selected="true"`.
