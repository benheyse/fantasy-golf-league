# SeasonTitle

The season badge and the large league name at the top of every page.

**Markup:** `.inner.title > p.badge.t-badge` + `h1.t-title`. It sits under the sticky header (TopBar and PageTabs).

**Tokens:** `accent` + `on-accent` (badge), `radius-sm`, `t-badge` (capitals come from the component), `t-title` / `t-title-wide` (40px on screens ≥ `breakpoint-wide`), `space-24`/`space-40` above, `space-20`/`space-28` below.

- The badge is the only place `accent` is used. Keep it that way so it stays special.
- The badge reads "<year> Season"; the title is the league name from `site/config.js`.
- Each season can hide the league name with `showTitle: false` in `site/config.js` (2026 does). The `h1` stays for screen readers (`sr-only`); only the badge shows. The 2027 site will use that space for highlights.
