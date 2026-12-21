# SeasonTitle

The large league name at the top of every page, and the season badge beside each page's first heading.

**Markup:** `.inner.title > h1.t-title`; the badge is `span.season-badge.t-season-badge` inside the page's first `caption` or rules `h2`, right after the heading's words. It sits under the sticky header (TopBar and PageTabs).

**Tokens:** `ink-strong` + `surface` (badge and circle), `brand-blue` + `on-brand-blue` (tile and golfer), `season-badge-height`, `season-badge-circle`, `radius-pill`, `t-season-badge` (each with a `-wide` size, except the radius), `t-title` / `t-title-wide` (40px on screens ≥ `breakpoint-wide`), `space-24`/`space-40` above, `space-20`/`space-28` below.

- This is the **Season badge**. All badges are named and compared in Assets > Badges.
- `accent` is used only for the Winner badge in a lineup and the Schedule's event prize amounts, plus the spare green Season badge. Keep it rare so it stays special.
- The badge shows only when the season's status in the database is `complete`; active and upcoming seasons get none. `app.js` adds it after each page draws, centered on the heading's words (`space-10` gap). On Events it sits beside the event name, above the date line.
- Two looks, and only one is used at a time. Black is in use; green is the original, kept as a spare. On the site, `seasonBadge` in `site/config.js` picks one (`'black'` or `'green'`). In a mockup, swap the badge markup and nothing else:
  - Black: `<span class="season-badge t-season-badge"><span class="season-badge-circle" aria-hidden="true"><span class="season-badge-tile"><span class="season-badge-golfer"></span></span></span>2026</span>`
  - Green: `<span class="badge heading-badge t-badge">2026</span>`
- The badge reads just the year ("2026"); the title is the league name from `site/config.js`.
- Each season can hide the league name with `showTitle: false` in `site/config.js` (2026 does). The `h1` stays for screen readers (`sr-only`); The 2027 site will use that space for highlights.
