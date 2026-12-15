# TopBar

The bar across the top of every page: a round Past Seasons button with a golfer silhouette and a down arrow on the left; its menu opens to the right.

**Markup** (built by `site/app.js`):
`header > .inner.bar > details.seasons > summary[aria-label="Past seasons"] > span.seasons-badge.t-button > span.seasons-icon` + `svg.seasons-caret`, then `.menu > a.t-menu` (one per link). The page tabs (`.inner.page-nav`) sit inside the same `header`.

**Tokens:** `header-height`, `control-height` (badge size), `border-hairline` + `line` (badge border, `line-strong` on hover), `shadow-raised` (badge), `brand-blue` + `space-28` (golfer icon), `ink-strong` (arrow), `menu-min-width`, `radius-lg`, `shadow-menu`, `surface-hover` (item hover), `space-6`/`space-8`/`space-12`/`space-16`.

- Sticky: the `header` (bar plus page tabs) stays at the top while the page scrolls. It has `surface` behind it and sits above the page (z-index 3); the menu and the player panel still open on top.
- No bottom rule: the page tabs below carry the line.
- The golfer is `assets/golfer.svg` (a plain shape) used as a mask, so its color comes from the CSS, not the file.
- The menu lists other seasons up to `currentSeason` and outside links from `site/config.js`. The consumer supplies only those links. Outside links (`pastSeasons`, like the original 2026 site) open in a new tab (`target="_blank" rel="noopener"`); our own seasons open in the same tab.
- The arrow turns over while the menu is open. The menu closes when the page changes.
- Do not add more buttons here without a design decision; the bar must fit a 375px phone.
