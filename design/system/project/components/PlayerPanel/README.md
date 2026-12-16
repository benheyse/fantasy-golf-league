# PlayerPanel

A panel that slides up from the bottom on phones (a centered card on wider screens) to show more about one player, with a round close button.

**Markup** (built by `openSheet()` in `site/sheet.js`): `dialog.sheet > .sheet-grip` + `button.sheet-close` (an SVG ✕) + `.sheet-body > header.sheet-head > h2.t-sheet-title` (team name, 20px, then any major winner badges, `img.major-badge` at `major-badge-height-title`), then `dl.sheet-stats` (each stat `div > dt.t-label` + `dd.t-sheet-stat`), then any content.

On Standings the content is:
- `statCards()`: `div.stat-cards > button.stat-card` × 2, each `span.stat-card-head.t-sheet-stat` (title + chevron) and `span.stat-card-body` (`span.stat-card-icon` medal tile, `span.t-card-stat` number, `span.stat-card-unit.t-card-unit` "Points"). Tapping a card opens its tab.
- `sheetTabs()`: `section.sheet-tabs > div.pills[role=tablist] > button.pill.t-pill[role=tab][aria-selected]` (SegmentPills look), then `.sheet-tab-panels > div[role=tabpanel]`, each holding a ScorecardList with a Total row, or `p.sheet-empty.t-small` when empty.

**Tokens:** `surface`, `radius-xl` (corners, cards), `shadow-sheet`, `scrim`, `sheet-max` / `sheet-max-height`, `grip` + `grip-width`/`grip-height`/`radius-xs`, `shadow-raised` (close), `line` + `border-hairline` (lines around the stats), `card` / `card-hover`, `brand-blue` + `on-brand-blue` + `radius-tile` + `card-icon-size` (32px medal tile, 18px medal; cards use `space-12` padding, `space-8` and `space-10` gaps), `border-rule` + `ink-strong` (rule above each tab), `ink-muted` (labels, empty note), `t-card-stat`, `t-card-unit`, `space-4`…`space-52`.

- Opens when a player row is tapped. Closes with the ✕, Esc, a tap outside, or a page change.
- Standings panel: stats Pos, Pts, Wins, Missed, Earned in one row of equal columns; cards 6/6 bonus and Winner bonus (points); tabs Money, 6/6 bonus, Winner bonus, Wins. Empty tabs say "No … yet this season."
- Panel tabs use 12px side padding so all four fit on one line on a 375px phone; they wrap if the screen is narrower.
- Tab panels share one grid cell, so the panel keeps the height of the longest tab and doesn't jump when switching. Hidden tabs are `inert`.
- This is where new per-player features go, so tables can stay narrow on phones.
- The preview is a still rendering; on the site it is a real modal dialog with a slide-up animation.
