# ScorecardList

A titled list of label / value rows under a heavy black rule, styled after a golf scorecard.

**Markup** (built by `detailList()` in `site/sheet.js`): `section.sheet-section > h3.t-sheet-heading` + `dl.details > dt.t-detail-label` / `dd.t-body` pairs.

**Tokens:** `border-rule` + `ink-strong` (top rule), `line` + `border-hairline` (row lines), `ink-muted` + `t-detail-label` (labels, capitals from the component), `space-12` (row padding), `space-8` (under the heading).

- The consumer supplies the heading and the label / value pairs.
- Use it inside the TeamPanel. Several lists can stack.
