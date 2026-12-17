# MessageRow

A full-width row inside a LeaderboardTable that marks a cut-off, such as the paid places or the playoff line.

**Markup** (built by `messageRow()` in `site/ui.js`; `table()` places it with its `line` option): `tr.line-row > td.line.t-line[colspan]` with the message, and an optional `a.line-link` under it.

**Tokens:** `t-line` (capitals from the component), `ink-muted` (text), `surface-hover` (row fill, also on hover), `row-height`, `space-6` / `space-12` (padding), `border-row` + `line` (divider, like other rows). Link: `ink-strong`, underlined, `space-4` above it, then `span.link-icon` (box with an arrow, `link-icon-size`, `space-4` before it, hidden from screen readers).

- The consumer supplies the place and the text in `site/config.js`, per season: `paidLine` (Segments), `profileTip` (Standings, under 3rd: tells people they can tap a name; null hides it) and `playoffLine` (Standings, shown only when `show: true`). A table can have several. `blue: true` sets the text in `brand-blue` (`td.line.blue`): used by every message row: the profile tip and playoff line on Standings, the paid line on Segments, the end-of-segment rows on Schedule. Either can add `link: { text, url }`, for example the playoff league.
- The row goes under the last player ranked at or above the place, so players tied at that place stay above it.
- Not tappable. Keep the text short: about 50 characters wraps to two lines on a phone.
