# SeasonTitle

The large league name at the top of every page, and the season badge beside each page's first heading.

**Markup:** `.inner.title > h1.t-title`; the badge is `span.badge.heading-badge.t-badge` inside the page's first `caption` or rules `h2`, right after the heading's words. It sits under the sticky header (TopBar and PageTabs).

**Tokens:** `accent` + `on-accent` (badge), `radius-sm`, `t-badge` (capitals come from the component), `t-title` / `t-title-wide` (40px on screens ≥ `breakpoint-wide`), `space-24`/`space-40` above, `space-20`/`space-28` below.

- `accent` is used only for the badge and the Schedule's event prize amounts. Keep it rare so it stays special.
- The badge shows only when the season's status in the database is `complete`; active and upcoming seasons get none. `app.js` adds it after each page draws, centered on the heading's words (`space-10` gap). On Events it sits beside the event name, above the date line.
- The badge reads just the year ("2026"); the title is the league name from `site/config.js`.
- Each season can hide the league name with `showTitle: false` in `site/config.js` (2026 does). The `h1` stays for screen readers (`sr-only`); The 2027 site will use that space for highlights.
