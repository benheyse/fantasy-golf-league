# MessageRow

A full-width row inside a LeaderboardTable that marks a cut-off, such as the paid places or the playoff line.

**Markup** (built by `messageRow()` in `site/ui.js`; `table()` places it with its `line` option): `tr.line-row > td.line.t-line[colspan]` with the message, and an optional `a.line-link` under it.

**Tokens:** `t-line` (capitals from the component), `ink-muted` (text), `surface-hover` (row fill, also on hover), `row-height`, `space-6` / `space-12` (padding), `border-row` + `line` (divider, like other rows). Link: `ink-strong`, underlined, `space-4` above it.

- The consumer supplies the place and the text in `site/config.js`, per season: `paidLine` (Segments) and `playoffLine` (Standings, shown only when `show: true`). Either can add `link: { text, url }`, for example the playoff league.
- The row goes under the last player ranked at or above the place, so players tied at that place stay above it.
- Not tappable. Keep the text short: about 50 characters wraps to two lines on a phone.
