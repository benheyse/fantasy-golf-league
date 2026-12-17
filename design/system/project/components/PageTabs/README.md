# PageTabs

The row of page links (Standings, Segments, Events, Schedule, Rules), directly under the top bar and above the season title, with a black underline on the selected page.

**Markup:** `header > .inner.page-nav > nav.tabs > a.t-tab` per page; the selected one has `aria-current="page"`.

**Tokens:** `ink-faint` (not selected), `ink-strong` (selected and hover), `border-track` (underline), `border-hairline` + `line` (rule under the row), `space-5`/`space-14` (tab padding above and below), `space-6` (smallest gap between tabs on phones; `space-10` side padding on wider screens), `space-4` (above), `t-tab` / `t-tab-wide`.

- The PlayerPanel's tabs share this look: `div.tabs.sheet-nav > button.t-tab[aria-selected]`.
- Lives inside the sticky `header` with the TopBar, so the tabs stay visible while scrolling.
- Add a page by adding one entry to the `pages` list in `site/app.js`; the tabs follow.
- On phones the tabs spread across the full width (all five fit a 375px phone); narrower screens scroll sideways instead of wrapping.
