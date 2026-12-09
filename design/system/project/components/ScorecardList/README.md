# ScorecardList

A titled list of label / value rows under a heavy black rule, styled after a golf scorecard.

**Markup** (built by `detailList()` in `site/sheet.js`): `section.sheet-section > h3.t-sheet-heading` (optional) + `dl.details > dt.t-detail-label` / `dd.t-body` pairs, and an optional Total row (`dt.total` / `dd.total.t-sheet-stat`, `ink-strong`, no line under it).

**Tokens:** `border-rule` + `ink-strong` (top rule), `line` + `border-hairline` (row lines), `ink-muted` + `t-detail-label` (labels, capitals from the component), `space-12` (row padding), `space-8` (under the heading).

- The consumer supplies the heading (or none), the label / value pairs and, if wanted, the total.
- Use it inside the PlayerPanel. Several lists can stack.
