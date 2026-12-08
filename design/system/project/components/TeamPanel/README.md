# TeamPanel

A panel that slides up from the bottom on phones (a centered card on wider screens) to show more about one team, with a round close button.

**Markup** (built by `openSheet()` in `site/sheet.js`): `dialog.sheet > .sheet-grip` + `button.sheet-close.t-icon` + `.sheet-body > header.sheet-head > h2.t-sheet-title` + `p.sheet-stats.t-sheet-stat` (each stat `span > span.label.t-sheet-stat-label` + value), then any content, usually ScorecardList sections.

**Tokens:** `surface`, `radius-xl` (top corners on phones), `shadow-sheet`, `scrim` (page behind), `sheet-max` / `sheet-max-height`, `grip` + `grip-width`/`grip-height`/`radius-xs`, `shadow-raised` (close), `space-16`…`space-52`.

- Opens when a team row is tapped. Closes with the ✕, Esc, a tap outside, or a page change.
- The consumer supplies a title, up to about three headline stats, and the content sections.
- This is where new per-team features go, so tables can stay narrow on phones.
- The preview is a still rendering; on the site it is a real modal dialog with a slide-up animation.
