# LeaderboardTable

The leaderboard: a heading, small capital column labels over a black rule, then one row per team with thin dividers.

**Markup** (built by `table()` in `site/ui.js`): `.table-wrap > table > caption.t-heading`, `th.<kind>.t-label`, `td.<kind>.t-cell`. Column kinds: `rank` (left, `rank-width` on phones, `rank-width-wide` wider), `move` (movement since the last event, `move-width`; uneven side padding sits the arrow 2px nearer Pos than Player), `text` (player, left), `number` (centered), `total` (centered, `ink-strong`). Rows that open the player panel get `tr.tappable` and the name becomes `button.row-open`. A missed event gets `tr.missed`.

**Movement column** (`moveColumn()` in `site/ui.js`): header `th.move.t-label-arrows` showing ↑↓; cells show ↑2 in `move-up` (green, `span.up`), ↓1 in `move-down` (red, `span.down`) or – in `ink-faint`, each with hidden words for screen readers. Standings and Segments use it; it compares places now with places before the last event.

**Major winner badge** (Standings only, `majorBadges()` in `site/pages/standings.js`): a team that won an event named in `config.majorBadges` gets that event's logo after its name: `span.major-badge[role=img][aria-label="Masters winner"]` holding a hidden `img` that sets the width from the logo's shape, painted in `major-gold` through a CSS mask (one-colour SVGs in `site/assets/`). Height `major-badge-height` (14px phones) / `major-badge-height-wide` (16px wider), `space-8` before it. `major-gold` (#fce300) is the owner's choice (Dec 16): only 1.3:1 on white, so it is decoration; the name and the screen-reader label carry the meaning.

**Tokens:** `t-heading`/`t-heading-wide`, `t-label` (capitals from the component), `t-label-arrows`, `t-cell`/`t-cell-wide`, `ink-muted` (labels), `ink-strong` (header rule and totals), `ink-faint` (movement, missed rows), `border-track` (header rule), `border-row` + `line` (row dividers; the table uses separate borders so half-pixel lines show on phones), `row-height`/`row-height-wide`, `move-width`/`move-width-wide`, `surface-hover` (row hover), `space-6`…`space-24` (cell padding; the first and last columns have no outside inset, so the lines start and end at the text).

- The consumer supplies the heading, the columns (label, value, kind) and the rows.
- On phones keep a table to about four or five columns; put the rest in the PlayerPanel.
- Numbers use tabular figures so columns line up.
- Show a zero that means "none" (such as Missed) as – so the table looks calmer.

Cells use `t-cell` (13px phones, 14px wider). The Rules page passes `styles` to `table()` so its tables use the smaller `t-rules-*` styles instead.
