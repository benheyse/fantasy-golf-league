# LeaderboardTable

The leaderboard: a heading, small capital column labels, then one row per team with hairlines between rows.

**Markup** (built by `table()` in `site/ui.js`): `.table-wrap > table > caption.t-heading`, `th.<kind>.t-label`, `td.<kind>.t-cell`. Column kinds: `rank` (left, `rank-width`), `text` (team, left), `number` (centered), `total` (centered, `ink-strong`). Rows that open the team panel get `tr.tappable` and the team name becomes `button.row-open`. A missed event gets `tr.missed`.

**Tokens:** `t-heading`/`t-heading-wide`, `t-label` (capitals from the component), `t-cell`/`t-cell-wide`, `ink-muted` (labels), `ink-strong` (totals), `ink-faint` (missed rows), `line` + `border-hairline`, `row-height`/`row-height-wide`, `surface-hover` (row hover), `space-6`…`space-10` (cell padding).

- The consumer supplies the heading, the columns (label, value, kind) and the rows.
- On phones keep a table to about four or five columns; put the rest in the TeamPanel.
- Numbers use tabular figures so columns line up.
