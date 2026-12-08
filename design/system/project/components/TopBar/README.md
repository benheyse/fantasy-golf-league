# TopBar

The bar across the top of every page: the league name on the left and the Past Seasons menu on the right.

**Markup** (built by `site/app.js`):
`header > .inner.bar > a.brand.t-brand` + `details > summary.t-button` + `.menu > a.t-menu` (one per link).

**Tokens:** `header-height`, `border-hairline` + `line` (bottom rule), `menu-min-width`, `radius-lg`, `shadow-menu`, `surface-hover` (item hover), `space-6`/`space-8`/`space-12`.

- The menu lists other seasons and outside links from `site/config.js`. The consumer supplies only those links.
- The menu closes when the page changes.
- Do not add more buttons here without a design decision; the bar must fit a 375px phone.
