# SeasonTitle

The season badge and the large league name at the top of every page.

**Markup:** `.inner.title > p.badge.t-badge` + `h1.t-title`. It sits under the sticky header (TopBar and PageTabs).

**Tokens:** `accent` + `on-accent` (badge), `radius-sm`, `t-badge` (capitals come from the component), `t-title` / `t-title-wide` (40px on screens ≥ `breakpoint-wide`), `space-24`/`space-40` above, `space-20`/`space-28` below.

- `accent` is used only for the badge and the Schedule's event prize amounts. Keep it rare so it stays special.
- The badge shows only when the season's status in the database is `complete`. Active seasons hide it (`.badge[hidden]`) and leave the space free. It appears a moment after the page loads, once the status arrives.
- The badge reads "<year> Season"; the title is the league name from `site/config.js`.
- Each season can hide the league name with `showTitle: false` in `site/config.js` (2026 does). The `h1` stays for screen readers (`sr-only`); only the badge shows. The 2027 site will use that space for highlights.
